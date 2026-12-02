import React, { useEffect, useState } from 'react';
import { BookMarked, Check, FileText, Sparkles, X, ArrowRight, Loader2 } from 'lucide-react';
import { DIFFICULTIES } from '../data/innovaCatalog.js';
import { fetchAiTutorInsight, isGeminiConfigured } from '../services/aiGenerator.js';
import { ConfettiBurst } from './ConfettiBurst.jsx';
import { MathText, PureTex } from './MathText.jsx';

export function ProblemCard({
  problem,
  problemKey,
  isGenerating,
  selectedLetter,
  onSelectOption,
  onNextProblem,
}) {
  const [aiNote, setAiNote] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  const isAnswered = Boolean(selectedLetter);
  const isCorrect = isAnswered && selectedLetter === problem?.correctLetter;
  const diffMeta = DIFFICULTIES.find((d) => d.id === problem?.difficulty) || DIFFICULTIES[1];

  useEffect(() => {
    setAiNote('');
    setAiLoading(false);
  }, [problemKey]);

  useEffect(() => {
    if (isCorrect) {
      setConfettiKey((k) => k + 1);
    }
  }, [isCorrect]);

  const handleAskAi = async () => {
    if (!problem || aiLoading) return;
    setAiLoading(true);
    try {
      const note = await fetchAiTutorInsight(problem, selectedLetter);
      setAiNote(note);
    } catch {
      setAiNote("AI ustoz bilan bog'lanishda xatolik yuz berdi. Yechim bosqichlarini ko'rib chiqing.");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <section
      key={problemKey}
      aria-label="Masala va javob variantlari"
      className="animate-card-enter relative xl:col-span-7 rounded-2xl border border-slate-800 bg-navy/95 p-5 sm:p-7 flex flex-col gap-5 shadow-xl shadow-black/25"
    >
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Header metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-800/80">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-matte border border-slate-700/90 text-xs sm:text-sm font-medium text-slate-200">
          <BookMarked className="w-4 h-4 text-gold shrink-0" aria-hidden="true" />
          <span>
            Innova to‘plam 2023 • {problem?.topicId}-mavzu
            {problem?.bookPage ? ` (${problem.bookPage}-bet)` : ''} • {problem?.problemNumber}-masala
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${diffMeta.badgeClass}`}>
            {diffMeta.label}
          </span>
          <span className="px-2.5 py-1 rounded-full text-xs font-mono font-semibold bg-matte border border-slate-700 text-slate-300">
            +{diffMeta.points} ball
          </span>
        </div>
      </div>

      {/* Question text or skeleton shimmer */}
      {isGenerating && !problem ? (
        <div className="space-y-3 py-2">
          <div className="relative overflow-hidden h-5 w-11/12 rounded-lg bg-slate-800/80 animate-shimmer" />
          <div className="relative overflow-hidden h-5 w-4/5 rounded-lg bg-slate-800/80 animate-shimmer" />
          <div className="relative overflow-hidden h-5 w-2/3 rounded-lg bg-slate-800/80 animate-shimmer" />
        </div>
      ) : (
        <article className={`min-h-[80px] transition-opacity duration-200 ${isGenerating ? 'opacity-50' : 'opacity-100'}`}>
          <h3 className="sr-only">Masala sharti</h3>
          <div className="text-base sm:text-lg leading-relaxed text-crisp font-medium">
            <MathText text={problem?.questionHtml || 'Masala yuklanmoqda...'} />
          </div>
        </article>
      )}

      {/* A-E Answer options with staggered animation */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="group" aria-label="Javob variantlari">
        {(problem?.options || []).map((opt, idx) => {
          const isThisSelected = selectedLetter === opt.letter;
          const isThisCorrect = opt.letter === problem.correctLetter;

          let cardClass =
            'border-slate-700/90 bg-matte hover:border-gold/80 hover:bg-slate-900/90 hover:-translate-y-0.5';
          let badgeClass = 'bg-navy border-slate-700 group-hover:border-gold/70 text-gold';
          let animClass = 'stagger-option';

          if (isAnswered) {
            if (isThisCorrect) {
              cardClass = 'border-2 border-emerald-500 bg-emerald-500/15 shadow-lg shadow-emerald-500/10';
              badgeClass = 'bg-emerald-500 border-emerald-400 text-matte';
              animClass = isThisSelected ? 'animate-correct-pop' : '';
            } else if (isThisSelected) {
              cardClass = 'border-2 border-rose-500 bg-rose-500/15';
              badgeClass = 'bg-rose-500 border-rose-400 text-matte';
              animClass = 'animate-wrong-shake';
            } else {
              cardClass = 'border-slate-800 bg-matte/55 opacity-55';
              badgeClass = 'bg-navy border-slate-800 text-slate-500';
              animClass = '';
            }
          }

          return (
            <button
              key={`${problemKey}-${opt.letter}`}
              type="button"
              disabled={isAnswered || isGenerating}
              onClick={() => onSelectOption(opt.letter)}
              style={{ '--sibling-index': idx + 1 }}
              className={`interactive-press group w-full min-h-[54px] px-4 py-3 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${cardClass} ${animClass}`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <span
                  className={`w-8 h-8 rounded-lg border font-mono font-bold text-sm flex items-center justify-center shrink-0 transition-colors ${badgeClass}`}
                >
                  {opt.letter}
                </span>
                <span className="text-sm sm:text-base font-semibold text-crisp truncate">
                  {opt.label}
                </span>
              </span>

              <span className="shrink-0" aria-hidden="true">
                {isAnswered && isThisCorrect && <Check className="w-5 h-5 text-emerald-400" />}
                {isAnswered && isThisSelected && !isThisCorrect && <X className="w-5 h-5 text-rose-400" />}
              </span>
            </button>
          );
        })}
      </div>

      {/* Feedback Banner */}
      {isAnswered && (
        <div
          className={`animate-card-enter rounded-xl p-3.5 border text-sm font-medium flex flex-wrap items-center justify-between gap-3 ${
            isCorrect
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200'
              : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
          }`}
        >
          <span>
            {isCorrect
              ? `Barakalla! To‘g‘ri javob (${problem.correctLetter}). +${diffMeta.points} ball qo‘shildi.`
              : `Noto‘g‘ri tanlov (${selectedLetter}). To‘g‘ri javob: ${problem.correctLetter}. Yechim tahlilini ko‘ring.`}
          </span>

          <button
            type="button"
            onClick={onNextProblem}
            className="interactive-press shrink-0 inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-lg bg-gold hover:bg-amber-400 text-matte font-bold text-xs sm:text-sm"
          >
            <span>Keyingi masala</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Step-by-step Solution + Gemini AI Tutor */}
      {isAnswered && problem?.solutionSteps && (
        <section
          aria-label="Yechim tahlili"
          className="animate-card-enter rounded-xl border border-gold/35 bg-matte/90 p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
            <h3 className="text-sm sm:text-base font-bold text-gold flex items-center gap-2">
              <FileText className="w-4 h-4" aria-hidden="true" />
              Yechim tahlili (Bosqichma-bosqich)
            </h3>

            {isGeminiConfigured() && (
              <button
                type="button"
                onClick={handleAskAi}
                disabled={aiLoading}
                className="interactive-press inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-sky-400/40 bg-sky-500/10 hover:bg-sky-500/20 text-xs font-semibold text-sky-200 disabled:opacity-60"
              >
                {aiLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-sky-300" aria-hidden="true" />
                )}
                <span>{aiNote ? 'AI izoh yangilash' : 'AI Ustoz izohi'}</span>
              </button>
            )}
          </div>

          <div className="space-y-3">
            {problem.solutionSteps.map((step, idx) => (
              <div
                key={`${problemKey}-step-${idx}`}
                style={{ '--sibling-index': idx + 1 }}
                className="stagger-step rounded-lg border border-slate-800/90 bg-navy/80 p-3"
              >
                <div className="text-xs font-semibold text-amber-300 mb-1.5">{step.title}</div>
                <PureTex tex={step.tex} displayMode={true} className="text-sm text-crisp overflow-x-auto" />
              </div>
            ))}
          </div>

          {aiNote && (
            <div className="animate-card-enter rounded-xl border border-sky-500/40 bg-sky-950/35 p-3.5 text-xs sm:text-sm text-sky-100 leading-relaxed">
              <div className="font-bold text-sky-300 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Gemini AI Ustoz maslahati
              </div>
              <MathText text={aiNote} />
            </div>
          )}
        </section>
      )}
    </section>
  );
}
