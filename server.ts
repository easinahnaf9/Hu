import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as WebReadableStream } from 'node:stream/web';
import { fileURLToPath } from 'node:url';
import {
  extractFacebookVideo,
  getMediaByToken,
  isAllowedFacebookMediaHost,
  safeFetch,
} from './server/fbExtractor.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

function buildContentDisposition(filename: string, inline = false): string {
  const dispositionType = inline ? 'inline' : 'attachment';
  const asciiFallback = filename
    .replace(/[^\x20-\x7E]/g, '_')
    .replace(/["\\]/g, '_');
  const encoded = encodeURIComponent(filename);
  return `${dispositionType}; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`;
}

async function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/extract', async (req: Request, res: Response) => {
    try {
      const rawUrl = req.body?.url;
      if (typeof rawUrl !== 'string' || !rawUrl.trim() || rawUrl.length > 2048) {
        res.status(400).json({
          code: 'INVALID_URL',
          message: 'Please provide a valid Facebook video link.',
        });
        return;
      }

      const video = await extractFacebookVideo(rawUrl.trim());
      res.json({ video });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'EXTRACTION_FAILED';

      if (message === 'INVALID_URL' || message.includes('Invalid URL')) {
        res.status(400).json({
          code: 'INVALID_URL',
          message: 'The link format is invalid. Paste a full https:// URL.',
        });
        return;
      }

      if (message === 'NOT_FACEBOOK_URL' || message.includes('supported Facebook host')) {
        res.status(400).json({
          code: 'NOT_FACEBOOK_URL',
          message: 'Only Facebook links (facebook.com, fb.watch, m.facebook.com) are supported.',
        });
        return;
      }

      if (message === 'VIDEO_NOT_FOUND_OR_PRIVATE') {
        res.status(404).json({
          code: 'VIDEO_NOT_FOUND_OR_PRIVATE',
          message:
            'Could not find a downloadable public video at this link. Make sure the post privacy is set to Public.',
        });
        return;
      }

      res.status(502).json({
        code: 'EXTRACTION_FAILED',
        message: 'Unable to fetch video metadata right now. Please try again.',
      });
    }
  });

  app.get('/api/download', async (req: Request, res: Response) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const entry = getMediaByToken(token);
    if (!entry) {
      res.status(404).json({ error: 'Download link expired. Please fetch the video link again.' });
      return;
    }

    try {
      const { response } = await safeFetch(
        entry.url,
        {
          method: 'GET',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Referer: 'https://www.facebook.com/',
          },
        },
        isAllowedFacebookMediaHost,
        4,
        60000
      );

      if (!response.ok || !response.body) {
        res.status(502).json({ error: 'Upstream video server rejected the download request.' });
        return;
      }

      const contentType = response.headers.get('content-type') || entry.contentType;
      const contentLength = response.headers.get('content-length');

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Disposition', buildContentDisposition(entry.filename, false));
      res.setHeader('Cache-Control', 'no-store');
      if (contentLength) {
        res.setHeader('Content-Length', contentLength);
      }

      const readable = Readable.fromWeb(response.body as unknown as WebReadableStream);
      readable.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });
      readable.pipe(res);
    } catch {
      if (!res.headersSent) {
        res.status(502).json({ error: 'Failed to stream video download.' });
      }
    }
  });

  app.get('/api/stream', async (req: Request, res: Response) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const entry = getMediaByToken(token);
    if (!entry) {
      res.status(404).json({ error: 'Preview link expired.' });
      return;
    }

    try {
      const headers: Record<string, string> = {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        Referer: 'https://www.facebook.com/',
      };
      const rangeHeader = req.headers.range;
      if (typeof rangeHeader === 'string' && /^bytes=\d*-\d*$/i.test(rangeHeader)) {
        headers.Range = rangeHeader;
      }

      const { response } = await safeFetch(
        entry.url,
        { method: 'GET', headers },
        isAllowedFacebookMediaHost,
        4,
        60000
      );

      if ((!response.ok && response.status !== 206) || !response.body) {
        res.status(502).end();
        return;
      }

      res.status(response.status);
      res.setHeader('Content-Type', response.headers.get('content-type') || entry.contentType);
      const acceptRanges = response.headers.get('accept-ranges');
      if (acceptRanges) res.setHeader('Accept-Ranges', acceptRanges);
      const contentRange = response.headers.get('content-range');
      if (contentRange) res.setHeader('Content-Range', contentRange);
      const contentLength = response.headers.get('content-length');
      if (contentLength) res.setHeader('Content-Length', contentLength);
      res.setHeader('Content-Disposition', buildContentDisposition(entry.filename, true));

      const readable = Readable.fromWeb(response.body as unknown as WebReadableStream);
      readable.on('error', () => res.end());
      readable.pipe(res);
    } catch {
      if (!res.headersSent) res.status(502).end();
    }
  });

  app.get('/api/thumbnail', async (req: Request, res: Response) => {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const asDownload = req.query.download === '1';
    const entry = getMediaByToken(token);
    if (!entry) {
      res.status(404).end();
      return;
    }

    try {
      const { response } = await safeFetch(
        entry.url,
        {
          method: 'GET',
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Referer: 'https://www.facebook.com/',
          },
        },
        isAllowedFacebookMediaHost,
        4,
        15000
      );

      if (!response.ok || !response.body) {
        res.status(502).end();
        return;
      }

      res.setHeader('Content-Type', response.headers.get('content-type') || 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=1800');
      if (asDownload) {
        res.setHeader('Content-Disposition', buildContentDisposition(entry.filename, false));
      }

      const readable = Readable.fromWeb(response.body as unknown as WebReadableStream);
      readable.on('error', () => res.end());
      readable.pipe(res);
    } catch {
      if (!res.headersSent) res.status(502).end();
    }
  });

  if (IS_PROD) {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FBVault server listening on http://localhost:${PORT}`);
  });
}

createApp();
