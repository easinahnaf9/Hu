import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Play,
  X,
} from 'lucide-react';
import type { TranslationContent } from '../i18n';
import type { ExtractedVideoResult, VideoQualityOption } from '../types';

interface VideoResultCardProps {
  video: ExtractedVideoResult;
  t: TranslationContent['result'];
}

function formatBytes(bytes: number | null, fallback: string): string {
  if (!bytes || bytes <= 0) return fallback;
  const mb = bytes / (1024 * 1024);
  if (mb >= 1) return `${mb.toFixed(1)} MB`;
  const kb = bytes / 1024;
  return `${Math.round(kb)} KB`;
}

function formatDuration(seconds: number | null): string | null {
  if (!seconds || seconds <= 0) return null;
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function VideoResultCard({ video, t }: VideoResultCardProps) {
  const [thumbFailed, setThumbFailed] = useState(false);
  const [previewOption, setPreviewOption] = useState<VideoQualityOption | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeDownloadId, setActiveDownloadId] = useState<string | null>(null);

  const durationText = formatDuration(video.durationSeconds);
  const primaryStreamOption = video.qualities[0] ?? null;

  const handleCopyDownloadUrl = async (option: VideoQualityOption) => {
    const absoluteUrl = `${window.location.origin}/api/download?token=${encodeURIComponent(
      option.downloadToken
    )}`;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopiedId(option.id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === option.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard write unavailable
    }
  };

  const handleDownloadClick = (option: VideoQualityOption) => {
    setActiveDownloadId(option.id);
    window.setTimeout(() => {
      setActiveDownloadId((prev) => (prev === option.id ? null : prev));
    }, 1600);
  };

  return (
    <section
      aria-label="Extracted video details"
      className="rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Left Media Preview Column */}
        <div className="lg:col-span-5 bg-slate-900 relative flex flex-col justify-between min-h-[240px] lg:min-h-[300px]">
          {previewOption ? (
            <div className="relative w-full h-full flex items-center justify-center bg-black">
              <video
                src={`/api/stream?token=${encodeURIComponent(previewOption.streamToken)}`}
                controls
                autoPlay
                playsInline
                className="w-full h-full max-h-[360px] object-contain"
              />
              <button
                type="button"
                onClick={() => setPreviewOption(null)}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-md bg-slate-950/80 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-950 transition-colors cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.closePreview}</span>
              </button>
            </div>
          ) : (
            <div className="relative w-full h-full min-h-[240px] lg:min-h-[300px] overflow-hidden">
              {video.thumbnailToken && !thumbFailed ? (
                <img
                  src={`/api/thumbnail?token=${encodeURIComponent(video.thumbnailToken)}`}
                  alt={video.title}
                  referrerPolicy="no-referrer"
                  onError={() => setThumbFailed(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 p-6 text-center">
                  <Film className="h-10 w-10 text-slate-400 mb-3" aria-hidden="true" />
                  <p className="text-sm font-medium text-slate-200 line-clamp-2 max-w-xs">
                    {video.title}
                  </p>
                </div>
              )}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />

              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                {primaryStreamOption && (
                  <button
                    type="button"
                    onClick={() => setPreviewOption(primaryStreamOption)}
                    className="inline-flex items-center gap-2 rounded-lg bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-900 shadow-sm hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-slate-900" aria-hidden="true" />
                    <span>{t.previewVideo}</span>
                  </button>
                )}

                {durationText && (
                  <span className="font-mono tabular-nums text-xs font-medium text-white bg-black/70 px-2.5 py-1 rounded">
                    {durationText}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Info & Quality Table Column */}
        <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 leading-snug text-balance">
              {video.title}
            </h2>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-slate-500">
              <span>{video.author}</span>
              {durationText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {t.durationLabel}: {durationText}
                  </span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>MP4</span>
            </div>
          </div>

          {/* Quality Rows Table */}
          <div className="border-t border-slate-200">
            <div className="grid grid-cols-12 gap-2 py-2.5 text-xs font-medium text-slate-500 border-b border-slate-100">
              <div className="col-span-4">{t.qualityHeader}</div>
              <div className="col-span-2 hidden sm:block">{t.formatHeader}</div>
              <div className="col-span-3 sm:col-span-2">{t.sizeHeader}</div>
              <div className="col-span-5 sm:col-span-4 text-right">{t.actionHeader}</div>
            </div>

            <div className="divide-y divide-slate-100">
              {video.qualities.map((option) => {
                const isHd = option.quality === 'HD';
                const isCopied = copiedId === option.id;
                const isStarting = activeDownloadId === option.id;
                return (
                  <div
                    key={option.id}
                    className="grid grid-cols-12 items-center gap-2 py-3.5"
                  >
                    <div className="col-span-4">
                      <div className="text-sm font-semibold text-slate-900">
                        {option.quality}{' '}
                        <span className="font-normal text-slate-500 tabular-nums">
                          ({option.resolution})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        {isHd ? t.hdDescription : t.sdDescription}
                      </div>
                    </div>

                    <div className="col-span-2 hidden sm:block text-xs font-mono text-slate-600">
                      {option.format}
                    </div>

                    <div className="col-span-3 sm:col-span-2 text-xs font-mono tabular-nums text-slate-700">
                      {formatBytes(option.sizeBytes, t.sizeUnknown)}
                    </div>

                    <div className="col-span-5 sm:col-span-4 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyDownloadUrl(option)}
                        aria-label={t.copyLink}
                        title={t.copyLink}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors shrink-0 cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Copy className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>

                      <a
                        href={`/api/download?token=${encodeURIComponent(option.downloadToken)}`}
                        onClick={() => handleDownloadClick(option)}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          isHd
                            ? 'bg-blue-600 text-white hover:bg-blue-700'
                            : 'border border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        <Download className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {isStarting
                            ? t.downloading
                            : isHd
                            ? t.downloadHd
                            : t.downloadSd}
                        </span>
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Optional Thumbnail Download Link */}
          {video.thumbnailToken && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <a
                href={`/api/thumbnail?token=${encodeURIComponent(
                  video.thumbnailToken
                )}&download=1`}
                className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors"
              >
                <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.downloadThumb}</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
