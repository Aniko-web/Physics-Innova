import React from 'react';
import { Zap, Loader2 } from 'lucide-react';
import { DIFFICULTIES } from '../data/innovaCatalog.js';

export function ControlBar({
  topicMeta,
  difficulty,
  onSelectDifficulty,
  onGenerate,
  isGenerating,
  isAnswered,
}) {
  return (
    <section
      aria-label="Masala boshqaruvi"
      className="animate-card-enter rounded-2xl border border-slate-800 bg-navy/95 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-lg shadow-black/20"
    >
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mb-1">
          <span className="font-semibold text-gold">{topicMeta?.chapterTitle || 'Fizika'}</span>
          <span aria-hidden="true">•</span>
          <span className="font-mono text-slate-300">{topicMeta?.id}-mavzu</span>
          {topicMeta?.page && (
            <>
              <span aria-hidden="true">•</span>
              <span className="font-mono text-slate-400">{topicMeta.page}-bet</span>
            </>
          )}
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-crisp tracking-tight truncate">
          {topicMeta?.title || 'Masala laboratoriyasi'}
        </h2>
      </div>

      <div className="flex flex-wrap items-center gap-3 shrink-0">
        <div
          className="inline-flex p-1 rounded-xl bg-matte border border-slate-800"
          role="group"
          aria-label="Qiyinlik darajasi"
        >
          {DIFFICULTIES.map((d) => {
            const active = d.id === difficulty;
            return (
              <button
                key={d.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDifficulty(d.id)}
                className={`interactive-press px-3.5 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-all ${
                  active
                    ? 'bg-gold text-matte shadow-sm'
                    : 'text-slate-300 hover:text-crisp hover:bg-slate-800/70'
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="interactive-press inline-flex items-center justify-center gap-2 px-5 min-h-[48px] rounded-xl bg-gold hover:bg-amber-400 text-matte font-bold text-sm sm:text-base shadow-lg shadow-amber-500/20 disabled:opacity-60"
        >
          {isGenerating ? (
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
          ) : (
            <Zap className="w-5 h-5" aria-hidden="true" />
          )}
          <span>
            {isGenerating
              ? 'Yaratilmoqda...'
              : isAnswered
                ? 'Keyingi masala'
                : 'Masala yaratish'}
          </span>
        </button>
      </div>
    </section>
  );
}
