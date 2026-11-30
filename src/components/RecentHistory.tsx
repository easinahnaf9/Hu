import { RotateCcw, Trash2 } from 'lucide-react';
import type { TranslationContent } from '../i18n';
import type { HistoryItem, Language } from '../types';

interface RecentHistoryProps {
  items: HistoryItem[];
  language: Language;
  t: TranslationContent['history'];
  onReload: (url: string) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

function formatRelativeTime(timestamp: number, lang: Language): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - timestamp) / 60000));
  if (diffMin < 1) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  if (diffMin < 60) {
    return lang === 'bn' ? `${diffMin} মিনিট আগে` : `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return lang === 'bn' ? `${diffHr} ঘণ্টা আগে` : `${diffHr}h ago`;
  }
  const diffDay = Math.floor(diffHr / 24);
  return lang === 'bn' ? `${diffDay} দিন আগে` : `${diffDay}d ago`;
}

export function RecentHistory({
  items,
  language,
  t,
  onReload,
  onRemove,
  onClearAll,
}: RecentHistoryProps) {
  return (
    <section id="recent-history" className="scroll-mt-24 py-12 border-t border-slate-200">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-slate-900">
            {t.heading}
          </h2>
          <p className="mt-1 text-sm text-slate-600">{t.subheading}</p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.clearAll}</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-10 text-center">
          <p className="text-sm font-medium text-slate-900">{t.emptyTitle}</p>
          <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">{t.emptyBody}</p>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50/70 transition-colors"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {item.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{item.author}</span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {formatRelativeTime(item.fetchedAt, language)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-slate-400 truncate max-w-[260px]">
                    {item.sourceUrl}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onReload(item.sourceUrl)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.reload}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={t.remove}
                  title={t.remove}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
