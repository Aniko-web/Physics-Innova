import React from 'react';
import { Award, CheckCircle2, Flame, RotateCcw } from 'lucide-react';

export function QuizSummaryCard({ results, topicMeta, onRestart }) {
  const total = results.length;
  const correct = results.filter((r) => r.isCorrect).length;
  const points = results.reduce((sum, r) => sum + (r.pointsEarned || 0), 0);
  const pct = total ? Math.round((correct / total) * 100) : 0;

  return (
    <section className="animate-card-enter rounded-2xl border border-gold/40 bg-navy/95 p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-6 shadow-2xl">
      <div className="w-16 h-16 rounded-2xl bg-gold/15 border border-gold/50 flex items-center justify-center mx-auto">
        <Award className="w-8 h-8 text-gold" aria-hidden="true" />
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-gold">
          10 talik test sessiyasi yakunlandi
        </p>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-crisp mt-1">
          {topicMeta?.id}-mavzu: {pct >= 80 ? 'A’lo natija!' : pct >= 50 ? 'Yaxshi harakat!' : 'Qayta mashq qiling!'}
        </h2>
        <p className="text-sm text-slate-400 mt-1">{topicMeta?.title}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-slate-800 bg-matte p-4">
          <div className="text-xs text-slate-400">To‘g‘ri javob</div>
          <div className="text-2xl font-mono font-bold text-emerald-400 mt-1">
            {correct}/{total}
          </div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-matte p-4">
          <div className="text-xs text-slate-400">Aniqlik</div>
          <div className="text-2xl font-mono font-bold text-sky-400 mt-1">{pct}%</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-matte p-4">
          <div className="text-xs text-slate-400">Jami ball</div>
          <div className="text-2xl font-mono font-bold text-gold mt-1">+{points}</div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {results.map((r, i) => (
          <span
            key={i}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
              r.isCorrect
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
            }`}
          >
            {r.isCorrect ? <CheckCircle2 className="w-3 h-3" /> : <Flame className="w-3 h-3 opacity-50" />}
            {i + 1}
          </span>
        ))}
      </div>

      <button
        type="button"
        onClick={onRestart}
        className="interactive-press inline-flex items-center justify-center gap-2 px-6 min-h-[48px] rounded-xl bg-gold hover:bg-amber-400 text-matte font-bold text-sm sm:text-base shadow-lg shadow-amber-500/20"
      >
        <RotateCcw className="w-4 h-4" aria-hidden="true" />
        <span>Yangi 10 talik test boshlash</span>
      </button>
    </section>
  );
}
