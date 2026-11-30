import crypto from 'node:crypto';
import dns from 'node:dns/promises';
import net from 'node:net';

export interface VideoQualityOption {
  id: string;
  quality: 'HD' | 'SD';
  label: string;
  resolution: string;
  format: 'MP4';
  sizeBytes: number | null;
  downloadToken: string;
  streamToken: string;
}

export interface ExtractedVideoResult {
  id: string;
  sourceUrl: string;
  canonicalUrl: string;
  title: string;
  author: string;
  durationSeconds: number | null;
  thumbnailToken: string | null;
  qualities: VideoQualityOption[];
}

interface StoredMediaEntry {
  url: string;
  filename: string;
  contentType: string;
  expiresAt: number;
}

const TOKEN_TTL_MS = 30 * 60 * 1000;
const MAX_TOKEN_STORE_SIZE = 600;
const mediaTokenStore = new Map<string, StoredMediaEntry>();

function pruneExpiredTokens(): void {
  const now = Date.now();
  for (const [key, entry] of mediaTokenStore.entries()) {
    if (entry.expiresAt <= now) {
      mediaTokenStore.delete(key);
    }
  }
  while (mediaTokenStore.size > MAX_TOKEN_STORE_SIZE) {
    const oldestKey = mediaTokenStore.keys().next().value;
    if (!oldestKey) break;
    mediaTokenStore.delete(oldestKey);
  }
}

function registerMediaToken(url: string, filename: string, contentType: string): string {
  pruneExpiredTokens();
  const token = crypto.randomUUID();
  mediaTokenStore.set(token, {
    url,
    filename,
    contentType,
    expiresAt: Date.now() + TOKEN_TTL_MS,
  });
  return token;
}

export function getMediaByToken(token: string): StoredMediaEntry | null {
  if (!token || typeof token !== 'string') return null;
  const entry = mediaTokenStore.get(token);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    mediaTokenStore.delete(token);
    return null;
  }
  return entry;
}

const FB_PAGE_HOST_PATTERN =
  /^(?:[a-z0-9-]+\.)*(?:facebook\.com|fb\.watch|fb\.com)$/i;

const FB_MEDIA_HOST_PATTERN =
  /^(?:[a-z0-9-]+\.)*(?:fbcdn\.net|facebook\.com|fbsbx\.com|fb\.watch|fb\.com|cdninstagram\.com)$/i;

export function isAllowedFacebookPageHost(hostname: string): boolean {
  if (!hostname || net.isIP(hostname) !== 0) return false;
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return FB_PAGE_HOST_PATTERN.test(normalized);
}

export function isAllowedFacebookMediaHost(hostname: string): boolean {
  if (!hostname || net.isIP(hostname) !== 0) return false;
  const normalized = hostname.toLowerCase().replace(/\.$/, '');
  return FB_MEDIA_HOST_PATTERN.test(normalized);
}

function isPrivateOrReservedIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true;
    if (lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')) {
      return true;
    }
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice(7);
      return isPrivateOrReservedIp(mapped);
    }
    return false;
  }
  return true;
}

async function assertPublicDns(hostname: string): Promise<void> {
  const records = await dns.lookup(hostname, { all: true });
  if (!records || records.length === 0) {
    throw new Error('Could not resolve hostname.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Blocked non-public network address.');
    }
  }
}

export async function safeFetch(
  inputUrl: string,
  init: RequestInit,
  hostValidator: (hostname: string) => boolean,
  maxRedirects = 6,
  timeoutMs = 15000
): Promise<{ response: globalThis.Response; finalUrl: string }> {
  let currentUrl = inputUrl;

  for (let hop = 0; hop <= maxRedirects; hop += 1) {
    let parsed: URL;
    try {
      parsed = new URL(currentUrl);
    } catch {
      throw new Error('Invalid URL format.');
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Only HTTP and HTTPS protocols are allowed.');
    }

    if (!hostValidator(parsed.hostname)) {
      throw new Error('URL domain is not a supported Facebook host.');
    }

    await assertPublicDns(parsed.hostname);

    const response = await fetch(parsed.toString(), {
      ...init,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: parsed.toString() };
      }

      const nextUrl = new URL(location, parsed.toString()).toString();

      // Handle Facebook login gate redirects that still carry the real target in ?next=
      const nextParsed = new URL(nextUrl);
      if (
        nextParsed.hostname.endsWith('facebook.com') &&
        nextParsed.pathname.startsWith('/login') &&
        nextParsed.searchParams.get('next')
      ) {
        const innerNext = nextParsed.searchParams.get('next')!;
        try {
          const innerUrl = new URL(innerNext);
          if (isAllowedFacebookPageHost(innerUrl.hostname)) {
            return { response, finalUrl: innerUrl.toString() };
          }
        } catch {
          // ignore invalid inner url
        }
      }

      currentUrl = nextUrl;
      continue;
    }

    return { response, finalUrl: parsed.toString() };
  }

  throw new Error('Too many redirects while resolving link.');
}

function decodeFbEscapedString(raw: string): string {
  if (!raw) return '';
  let decoded = raw
    .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/\\\//g, '/')
    .replace(/\\"/g, '"')
    .replace(/\\n/g, ' ')
    .replace(/\\r/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

  // Decode numeric HTML entities like &#064;
  decoded = decoded.replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)));
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  return decoded.trim();
}

function isValidMediaCandidate(url: string): boolean {
  if (!url || !url.startsWith('http')) return false;
  try {
    const parsed = new URL(url);
    return isAllowedFacebookMediaHost(parsed.hostname);
  } catch {
    return false;
  }
}

function extractFirstMatch(html: string, patterns: RegExp[]): string | null {
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match && match[1]) {
      const cleaned = decodeFbEscapedString(match[1]);
      if (cleaned) return cleaned;
    }
  }
  return null;
}

function extractAllMediaMatches(html: string, patterns: RegExp[]): string[] {
  const results: string[] = [];
  const seen = new Set<string>();
  for (const pattern of patterns) {
    const globalPattern = new RegExp(
      pattern.source,
      pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
    );
    let match: RegExpExecArray | null;
    while ((match = globalPattern.exec(html)) !== null) {
      if (match[1]) {
        const cleaned = decodeFbEscapedString(match[1]);
        if (isValidMediaCandidate(cleaned) && !seen.has(cleaned)) {
          seen.add(cleaned);
          results.push(cleaned);
        }
      }
    }
  }
  return results;
}

function sanitizeTitle(raw: string | null): string {
  if (!raw) return 'Facebook Video';
  const cleaned = raw
    .replace(/\s*\|\s*Facebook\s*$/i, '')
    .replace(/\s*-\s*Facebook\s*$/i, '')
    .replace(/\s+/g, ' ')
    .trim();
  const lower = cleaned.toLowerCase();
  if (
    !cleaned ||
    lower === 'facebook' ||
    lower === 'watch' ||
    lower.includes('log in or sign up') ||
    lower.includes('login') && lower.length < 25
  ) {
    return 'Facebook Video';
  }
  return cleaned.length > 140 ? `${cleaned.slice(0, 137)}...` : cleaned;
}

function sanitizeFilename(title: string, quality: string): string {
  const base = title
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);
  const safeBase = base || 'facebook-video';
  return `fbvault-${safeBase}-${quality.toLowerCase()}.mp4`;
}

function extractVideoIdFromUrl(urlStr: string): string | null {
  const patterns = [
    /\/videos\/(?:t\.\d+\/)?(\d+)/i,
    /\/reel\/(\d+)/i,
    /[?&]v=(\d+)/i,
    /\/watch\/?\?v=(\d+)/i,
    /story_fbid=(\d+)/i,
  ];
  for (const p of patterns) {
    const m = urlStr.match(p);
    if (m && m[1]) return m[1];
  }
  return null;
}

function normalizeFacebookUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('INVALID_URL');
  }
  if (!isAllowedFacebookPageHost(parsed.hostname)) {
    throw new Error('NOT_FACEBOOK_URL');
  }
  // Handle l.facebook.com redirect wrappers
  if ((parsed.hostname === 'l.facebook.com' || parsed.hostname === 'lm.facebook.com') && parsed.searchParams.get('u')) {
    const inner = new URL(parsed.searchParams.get('u')!);
    if (isAllowedFacebookPageHost(inner.hostname)) {
      return inner.toString();
    }
  }
  return parsed.toString();
}

const DESKTOP_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
  'Cache-Control': 'no-cache',
  Pragma: 'no-cache',
  'Sec-Fetch-Dest': 'document',
  'Sec-Fetch-Mode': 'navigate',
  'Sec-Fetch-Site': 'none',
  'Sec-Fetch-User': '?1',
  'Upgrade-Insecure-Requests': '1',
};

const MOBILE_HEADERS: Record<string, string> = {
  'User-Agent':
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9',
};

interface ParsedHtmlStreams {
  hdUrls: string[];
  sdUrls: string[];
  title: string | null;
  author: string | null;
  thumbnail: string | null;
  durationSeconds: number | null;
  canonicalUrl: string | null;
}

function parseStreamsFromHtml(html: string): ParsedHtmlStreams {
  const hdUrls = extractAllMediaMatches(html, [
    /"browser_native_hd_url"\s*:\s*"([^"]+)"/,
    /"playable_url_quality_hd"\s*:\s*"([^"]+)"/,
    /"hd_src_no_ratelimit"\s*:\s*"([^"]+)"/,
    /"hd_src"\s*:\s*"([^"]+)"/,
    /hd_src_no_ratelimit\s*:\s*"([^"]+)"/,
    /hd_src\s*:\s*"([^"]+)"/,
  ]);

  const sdUrls = extractAllMediaMatches(html, [
    /"browser_native_sd_url"\s*:\s*"([^"]+)"/,
    /"playable_url"\s*:\s*"([^"]+)"/,
    /"sd_src_no_ratelimit"\s*:\s*"([^"]+)"/,
    /"sd_src"\s*:\s*"([^"]+)"/,
    /sd_src_no_ratelimit\s*:\s*"([^"]+)"/,
    /sd_src\s*:\s*"([^"]+)"/,
    /<meta\s+property=["']og:video:secure_url["']\s+content=["']([^"']+)["']/i,
    /<meta\s+property=["']og:video["']\s+content=["']([^"']+)["']/i,
  ]);

  // Extract mbasic /video_redirect/?src= links
  const videoRedirectRegex = /href="\/video_redirect\/\?src=([^"&]+)"/gi;
  let vrMatch: RegExpExecArray | null;
  while ((vrMatch = videoRedirectRegex.exec(html)) !== null) {
    try {
      const decoded = decodeURIComponent(vrMatch[1]);
      if (isValidMediaCandidate(decoded) && !sdUrls.includes(decoded)) {
        sdUrls.push(decoded);
      }
    } catch {
      // ignore invalid encoding
    }
  }

  const title = extractFirstMatch(html, [
    /<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i,
    /<meta\s+name=["']twitter:title["']\s+content=["']([^"']+)["']/i,
    /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i,
    /"message"\s*:\s*\{\s*"text"\s*:\s*"([^"]{3,200})"/,
    /<title[^>]*>([^<]+)<\/title>/i,
  ]);

  const author = extractFirstMatch(html, [
    /"owning_profile"\s*:\s*\{[^}]*?"name"\s*:\s*"([^"]+)"/,
    /"owner"\s*:\s*\{[^}]*?"name"\s*:\s*"([^"]+)"/,
    /"authorName"\s*:\s*"([^"]+)"/,
    /"actors"\s*:\s*\[\s*\{\s*"[^"]*"\s*:\s*"[^"]*"\s*,\s*"name"\s*:\s*"([^"]+)"/,
  ]);

  const thumbnail = extractFirstMatch(html, [
    /"preferred_thumbnail"\s*:\s*\{\s*"image"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/,
    /"thumbnailImage"\s*:\s*\{\s*"uri"\s*:\s*"([^"]+)"/,
    /<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i,
    /<meta\s+name=["']twitter:image["']\s+content=["']([^"']+)["']/i,
    /"thumbnail_src"\s*:\s*"([^"]+)"/,
  ]);

  let durationSeconds: number | null = null;
  const durationMsMatch = html.match(/"playable_duration_in_ms"\s*:\s*(\d+)/);
  if (durationMsMatch && durationMsMatch[1]) {
    durationSeconds = Math.max(1, Math.round(Number(durationMsMatch[1]) / 1000));
  } else {
    const durationSecMatch = html.match(/"duration"\s*:\s*(\d+)/);
    if (durationSecMatch && durationSecMatch[1]) {
      const val = Number(durationSecMatch[1]);
      if (val > 0 && val < 86400) {
        durationSeconds = val;
      }
    }
  }

  const canonicalUrl = extractFirstMatch(html, [
    /<meta\s+property=["']og:url["']\s+content=["']([^"']+)["']/i,
    /<link\s+rel=["']canonical["']\s+href=["']([^"']+)["']/i,
  ]);

  return {
    hdUrls,
    sdUrls,
    title,
    author,
    thumbnail: thumbnail && isValidMediaCandidate(thumbnail) ? thumbnail : null,
    durationSeconds,
    canonicalUrl:
      canonicalUrl && canonicalUrl.startsWith('http') ? canonicalUrl : null,
  };
}

async function probeContentLength(mediaUrl: string): Promise<number | null> {
  try {
    const { response } = await safeFetch(
      mediaUrl,
      {
        method: 'HEAD',
        headers: {
          'User-Agent': DESKTOP_HEADERS['User-Agent'],
          Referer: 'https://www.facebook.com/',
        },
      },
      isAllowedFacebookMediaHost,
      3,
      4500
    );
    const len = response.headers.get('content-length');
    if (len) {
      const parsed = Number(len);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  } catch {
    // Size probing is best-effort only
  }
  return null;
}

export async function extractFacebookVideo(rawUrl: string): Promise<ExtractedVideoResult> {
  const normalizedUrl = normalizeFacebookUrl(rawUrl);

  let canonicalUrl = normalizedUrl;
  const mergedHd: string[] = [];
  const mergedSd: string[] = [];
  let bestTitle: string | null = null;
  let bestAuthor: string | null = null;
  let bestThumbnail: string | null = null;
  let bestDuration: number | null = null;

  const mergeParsed = (parsed: ParsedHtmlStreams) => {
    for (const u of parsed.hdUrls) {
      if (!mergedHd.includes(u)) mergedHd.push(u);
    }
    for (const u of parsed.sdUrls) {
      if (!mergedSd.includes(u) && !mergedHd.includes(u)) mergedSd.push(u);
    }
    if (!bestTitle || bestTitle === 'Facebook Video') {
      const candidate = sanitizeTitle(parsed.title);
      if (candidate !== 'Facebook Video') bestTitle = candidate;
    }
    if (!bestAuthor && parsed.author) {
      bestAuthor = parsed.author;
    }
    if (!bestThumbnail && parsed.thumbnail) {
      bestThumbnail = parsed.thumbnail;
    }
    if (bestDuration === null && parsed.durationSeconds !== null) {
      bestDuration = parsed.durationSeconds;
    }
    if (parsed.canonicalUrl && isAllowedFacebookPageHost(new URL(parsed.canonicalUrl).hostname)) {
      canonicalUrl = parsed.canonicalUrl;
    }
  };

  // Strategy 1: Desktop fetch (also resolves fb.watch / /share/ redirects)
  try {
    const desktopTarget = new URL(normalizedUrl);
    if (desktopTarget.hostname === 'm.facebook.com' || desktopTarget.hostname === 'mbasic.facebook.com') {
      desktopTarget.hostname = 'www.facebook.com';
    }
    const { response, finalUrl } = await safeFetch(
      desktopTarget.toString(),
      { method: 'GET', headers: DESKTOP_HEADERS },
      isAllowedFacebookPageHost
    );
    canonicalUrl = finalUrl;
    if (response.ok) {
      const html = await response.text();
      mergeParsed(parseStreamsFromHtml(html));
    }
  } catch {
    // Continue to fallback strategies
  }

  // Strategy 2: Official Facebook Video Plugin Embed endpoint (if HD/SD still incomplete)
  if (mergedHd.length === 0 || mergedSd.length === 0) {
    try {
      const pluginUrl = `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(
        canonicalUrl
      )}&show_text=false&width=1280`;
      const { response } = await safeFetch(
        pluginUrl,
        {
          method: 'GET',
          headers: {
            ...DESKTOP_HEADERS,
            Referer: 'https://www.facebook.com/',
          },
        },
        isAllowedFacebookPageHost
      );
      if (response.ok) {
        const html = await response.text();
        mergeParsed(parseStreamsFromHtml(html));
      }
    } catch {
      // Continue to mobile fallback
    }
  }

  // Strategy 3: Mobile / mbasic fallback if no playable streams found yet
  if (mergedHd.length === 0 && mergedSd.length === 0) {
    try {
      const mobileTarget = new URL(canonicalUrl);
      if (mobileTarget.hostname === 'www.facebook.com' || mobileTarget.hostname === 'facebook.com') {
        mobileTarget.hostname = 'm.facebook.com';
      }
      const { response } = await safeFetch(
        mobileTarget.toString(),
        { method: 'GET', headers: MOBILE_HEADERS },
        isAllowedFacebookPageHost
      );
      if (response.ok) {
        const html = await response.text();
        mergeParsed(parseStreamsFromHtml(html));
      }
    } catch {
      // Ignore mobile fallback failure
    }
  }

  // Strategy 4: Try watch?v=<id> canonical URL if video ID was found but streams still empty
  if (mergedHd.length === 0 && mergedSd.length === 0) {
    const videoId = extractVideoIdFromUrl(canonicalUrl) ?? extractVideoIdFromUrl(normalizedUrl);
    if (videoId) {
      try {
        const watchUrl = `https://www.facebook.com/watch/?v=${videoId}`;
        const { response } = await safeFetch(
          watchUrl,
          { method: 'GET', headers: DESKTOP_HEADERS },
          isAllowedFacebookPageHost
        );
        if (response.ok) {
          const html = await response.text();
          mergeParsed(parseStreamsFromHtml(html));
        }
      } catch {
        // Ignore watch fallback failure
      }
    }
  }

  if (mergedHd.length === 0 && mergedSd.length === 0) {
    throw new Error('VIDEO_NOT_FOUND_OR_PRIVATE');
  }

  const finalTitle = sanitizeTitle(bestTitle);
  const videoId =
    extractVideoIdFromUrl(canonicalUrl) ??
    extractVideoIdFromUrl(normalizedUrl) ??
    crypto.createHash('sha256').update(canonicalUrl).digest('hex').slice(0, 12);

  const hdUrl = mergedHd[0] ?? null;
  const sdUrl = mergedSd[0] ?? null;

  const [hdSize, sdSize] = await Promise.all([
    hdUrl ? probeContentLength(hdUrl) : Promise.resolve(null),
    sdUrl ? probeContentLength(sdUrl) : Promise.resolve(null),
  ]);

  const qualities: VideoQualityOption[] = [];

  if (hdUrl) {
    const filename = sanitizeFilename(finalTitle, 'hd');
    qualities.push({
      id: `${videoId}-hd`,
      quality: 'HD',
      label: 'HD Video (High Definition)',
      resolution: '720p / 1080p',
      format: 'MP4',
      sizeBytes: hdSize,
      downloadToken: registerMediaToken(hdUrl, filename, 'video/mp4'),
      streamToken: registerMediaToken(hdUrl, filename, 'video/mp4'),
    });
  }

  if (sdUrl) {
    const filename = sanitizeFilename(finalTitle, 'sd');
    qualities.push({
      id: `${videoId}-sd`,
      quality: 'SD',
      label: 'SD Video (Standard Definition)',
      resolution: '360p / 480p',
      format: 'MP4',
      sizeBytes: sdSize,
      downloadToken: registerMediaToken(sdUrl, filename, 'video/mp4'),
      streamToken: registerMediaToken(sdUrl, filename, 'video/mp4'),
    });
  }

  const thumbnailToken = bestThumbnail
    ? registerMediaToken(bestThumbnail, `fbvault-thumb-${videoId}.jpg`, 'image/jpeg')
    : null;

  return {
    id: videoId,
    sourceUrl: normalizedUrl,
    canonicalUrl,
    title: finalTitle,
    author: bestAuthor || 'Facebook Creator',
    durationSeconds: bestDuration,
    thumbnailToken,
    qualities,
  };
}
