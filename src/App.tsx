import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  ClipboardPaste,
  Link2,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { Header } from './components/Header';
import { VideoResultCard } from './components/VideoResultCard';
import { RecentHistory } from './components/RecentHistory';
import { GuideAndFaq } from './components/GuideAndFaq';
import { TRANSLATIONS } from './i18n';
import type { ExtractedVideoResult, HistoryItem, Language } from './types';

const HISTORY_STORAGE_KEY = 'fbvault_recent_history_v1';
const LANG_STORAGE_KEY = 'fbvault_lang_v1';

const FB_HOST_REGEX = /(?:^|\.)(facebook\.com|fb\.watch|fb\.com)$/i;

function isFacebookUrl(input: string): { valid: boolean; reason?: 'empty' | 'invalid' | 'not_fb' } {
  const trimmed = input.trim();
  if (!trimmed) return { valid: false, reason: 'empty' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, reason: 'invalid' };
    }
    if (!FB_HOST_REGEX.test(parsed.hostname)) {
      return { valid: false, reason: 'not_fb' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'invalid' };
  }
}

export default function App() {
  const [language, setLanguage] = useState<Language>(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      return saved === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [urlInput, setUrlInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [clipboardHint, setClipboardHint] = useState<string | null>(null);
  const [result, setResult] = useState<ExtractedVideoResult | null>(null);

  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, 6) : [];
    } catch {
      return [];
    }
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const t = TRANSLATIONS[language];

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, language);
      document.documentElement.lang = language;
    } catch {
      // Ignore storage errors
    }
  }, [language]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  const fetchVideo = async (targetUrl: string) => {
    const validation = isFacebookUrl(targetUrl);
    if (!validation.valid) {
      if (validation.reason === 'empty') setErrorMessage(t.errors.emptyUrl);
      else if (validation.reason === 'not_fb') setErrorMessage(t.errors.notFacebook);
      else setErrorMessage(t.errors.invalidUrl);
      setResult(null);
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    setClipboardHint(null);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: targetUrl.trim() }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        const code = data?.code as string | undefined;
        if (code === 'INVALID_URL') setErrorMessage(t.errors.invalidUrl);
        else if (code === 'NOT_FACEBOOK_URL') setErrorMessage(t.errors.notFacebook);
        else if (code === 'VIDEO_NOT_FOUND_OR_PRIVATE') {
          setErrorMessage(t.errors.privateOrMissing);
        } else {
          setErrorMessage(t.errors.generic);
        }
        setResult(null);
        return;
      }

      const extracted = data.video as ExtractedVideoResult;
      setResult(extracted);

      setHistory((prev) => {
        const filtered = prev.filter(
          (item) => item.id !== extracted.id && item.sourceUrl !== extracted.sourceUrl
        );
        const nextItem: HistoryItem = {
          id: extracted.id,
          sourceUrl: extracted.sourceUrl,
          title: extracted.title,
          author: extracted.author,
          durationSeconds: extracted.durationSeconds,
          fetchedAt: Date.now(),
        };
        return [nextItem, ...filtered].slice(0, 6);
      });
    } catch {
      setErrorMessage(t.errors.generic);
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchVideo(urlInput);
  };

  const handlePasteFromClipboard = async () => {
    setClipboardHint(null);
    inputRef.current?.focus();

    if (!navigator.clipboard?.readText) {
      setClipboardHint(t.hero.clipboardDenied);
      return;
    }

    try {
      const text = (await navigator.clipboard.readText()).trim();
      if (!text) {
        setClipboardHint(t.hero.clipboardDenied);
        return;
      }
      setUrlInput(text);
      setErrorMessage(null);
      if (isFacebookUrl(text).valid) {
        void fetchVideo(text);
      }
    } catch {
      setClipboardHint(t.hero.clipboardDenied);
    }
  };

  const handleHeaderPasteAction = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void handlePasteFromClipboard();
  };

  const handleReloadFromHistory = (url: string) => {
    setUrlInput(url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void fetchVideo(url);
  };

  const handleRemoveHistoryItem = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header t={t.nav} onPasteAction={handleHeaderPasteAction} />

      <main className="flex-1">
        {/* Hero & Primary Downloader Anchor */}
        <section className="mx-auto max-w-6xl px-6 pt-12 pb-12 sm:pt-16 sm:pb-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div className="text-xs sm:text-sm text-slate-500 flex items-center gap-2">
              <span>Facebook Watch</span>
              <span aria-hidden="true">·</span>
              <span>Reels</span>
              <span aria-hidden="true">·</span>
              <span>HD / SD MP4</span>
            </div>

            {/* Language Switcher Segmented Control */}
            <div
              role="group"
              aria-label="Language switch"
              className="inline-flex items-center self-start rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === 'bn'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                বাংলা
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  language === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <div className="max-w-3xl">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.15] text-balance">
              {t.hero.title}
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>
          </div>

          {/* Main URL Input Bar */}
          <form onSubmit={handleSubmit} className="mt-8" noValidate>
            <label htmlFor="fb-video-url" className="sr-only">
              {t.hero.inputLabel}
            </label>

            <div className="flex flex-col sm:flex-row items-stretch gap-3 rounded-xl border border-slate-300 bg-white p-2 shadow-sm focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-600/20 transition-all">
              <div className="relative flex flex-1 items-center min-w-0">
                <Link2
                  className="ml-3 h-5 w-5 text-slate-400 shrink-0"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  id="fb-video-url"
                  type="url"
                  value={urlInput}
                  onChange={(e) => {
                    setUrlInput(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={t.hero.placeholder}
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full bg-transparent px-3 py-3 text-sm sm:text-base text-slate-900 placeholder:text-slate-400 focus:outline-none min-w-0"
                />

                {urlInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setUrlInput('');
                      setErrorMessage(null);
                      inputRef.current?.focus();
                    }}
                    aria-label={t.hero.clearButton}
                    title={t.hero.clearButton}
                    className="mr-1 inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboard()}
                  className="mr-1 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.hero.pasteButton}</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-6 py-3 text-sm sm:text-base font-semibold text-white hover:bg-blue-700 disabled:opacity-70 disabled:cursor-not-allowed transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{t.hero.fetchingButton}</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    <span>{t.hero.fetchButton}</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span>{t.hero.supportedInlineLabel}</span>
              <span className="font-mono text-slate-600">facebook.com/watch</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600">facebook.com/reel</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600">fb.watch</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-slate-600">facebook.com/share/v</span>
            </div>

            {clipboardHint && (
              <p className="mt-2.5 text-xs text-slate-600" role="status">
                {clipboardHint}
              </p>
            )}
          </form>

          {/* Dynamic Output Area: Loading Skeleton / Error / Result Card */}
          {isLoading && (
            <div
              aria-busy="true"
              aria-label="Loading video preview"
              className="mt-8 rounded-xl border border-slate-200 bg-white overflow-hidden animate-pulse"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-5 bg-slate-200 min-h-[240px] lg:min-h-[300px]" />
                <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                  <div className="space-y-3">
                    <div className="h-6 w-3/4 rounded bg-slate-200" />
                    <div className="h-4 w-1/3 rounded bg-slate-100" />
                  </div>
                  <div className="space-y-4 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-32 rounded bg-slate-200" />
                      <div className="h-10 w-36 rounded-lg bg-slate-200" />
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="h-5 w-32 rounded bg-slate-100" />
                      <div className="h-10 w-36 rounded-lg bg-slate-100" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {!isLoading && errorMessage && (
            <div
              role="alert"
              className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50/70 p-5 text-red-900"
            >
              <div className="flex items-start gap-3">
                <AlertCircle
                  className="h-5 w-5 text-red-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-sm leading-relaxed">{errorMessage}</p>
              </div>
              <button
                type="button"
                onClick={() => void fetchVideo(urlInput)}
                className="inline-flex items-center justify-center rounded-lg border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {t.errors.retry}
              </button>
            </div>
          )}

          {!isLoading && result && (
            <div className="mt-8">
              <VideoResultCard video={result} t={t.result} />
            </div>
          )}
        </section>

        {/* Secondary Sections Container */}
        <div className="mx-auto max-w-6xl px-6">
          <RecentHistory
            items={history}
            language={language}
            t={t.history}
            onReload={handleReloadFromHistory}
            onRemove={handleRemoveHistoryItem}
            onClearAll={handleClearHistory}
          />

          <GuideAndFaq
            steps={t.steps}
            supported={t.supported}
            faq={t.faq}
          />
        </div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex flex-col gap-1">
            <span className="font-medium text-slate-800">{t.footer.copyright}</span>
            <p>{t.footer.disclaimer}</p>
          </div>
          <div className="flex items-center gap-6 shrink-0">
            <a
              href="#how-it-works"
              className="hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              {t.nav.howItWorks}
            </a>
            <a
              href="#supported-links"
              className="hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              {t.nav.supported}
            </a>
            <a
              href="#faq"
              className="hover:text-slate-900 transition-colors whitespace-nowrap"
            >
              {t.nav.faq}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
