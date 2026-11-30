import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { TranslationContent } from '../i18n';

interface GuideAndFaqProps {
  steps: TranslationContent['steps'];
  supported: TranslationContent['supported'];
  faq: TranslationContent['faq'];
}

export function GuideAndFaq({ steps, supported, faq }: GuideAndFaqProps) {
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  return (
    <>
      {/* How It Works Section */}
      <section id="how-it-works" className="scroll-mt-24 py-12 border-t border-slate-200">
        <div className="max-w-2xl mb-8">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 text-balance">
            {steps.heading}
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            {steps.subheading}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {steps.items.map((step) => (
            <div
              key={step.num}
              className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col justify-between"
            >
              <div>
                <span className="font-mono text-sm font-medium text-blue-600 tabular-nums">
                  {step.num}
                </span>
                <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {step.body}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Formats Section */}
      <section id="supported-links" className="scroll-mt-24 py-12 border-t border-slate-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900 text-balance">
              {supported.heading}
            </h2>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {supported.subheading}
            </p>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {supported.items.map((item) => (
              <div key={item.title} className="p-5 sm:px-6 flex flex-col gap-1.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <code className="font-mono text-xs text-blue-700 bg-blue-50/80 px-2.5 py-1 rounded truncate max-w-full">
                    {item.example}
                  </code>
                </div>
                <p className="text-xs sm:text-sm text-slate-600">{item.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="scroll-mt-24 py-12 border-t border-slate-200">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
              {faq.heading}
            </h2>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {faq.items.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-medium text-slate-900">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 text-slate-500 shrink-0 transition-transform duration-150 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-0.5 text-sm text-slate-600 leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
