import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  ArrowRight,
  CheckCircle2,
  XCircle,
  SlidersHorizontal,
  BookMarked,
  Lightbulb,
} from 'lucide-react';
import { DIFFICULTIES } from '../data/innovaCatalog.js';
import { PhysicsCanvas } from './PhysicsCanvas.jsx';
import { MathText, PureTex } from './MathText.jsx';
import { ConfettiBurst } from './ConfettiBurst.jsx';

export function OpenLabView({ lab, isLoading, onNextLab, onLabSolved }) {
  const canvasRef = useRef(null);
  const [sliderValues, setSliderValues] = useState({});
  const [userAnswer, setUserAnswer] = useState('');
  const [checkState, setCheckState] = useState('idle'); // 'idle' | 'correct' | 'wrong'
  const [showHint, setShowHint] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);

  useEffect(() => {
    if (!lab) return;
    const defaults = {};
    for (const s of lab.sliders || []) {
      defaults[s.key] = s.defaultValue;
    }
    setSliderValues(defaults);
    setUserAnswer('');
    setCheckState('idle');
    setShowHint(false);
  }, [lab]);

  const liveSimParams = useMemo(() => {
    if (!lab) return null;
    const merged = { ...(lab.simParams || {}), ...sliderValues };
    // Recalculate derived values for collision/projectile when sliders move
    if (lab.simType === 'collision' && merged.m1 && merged.m2) {
      const vFinal = (merged.m1 * merged.v1 + merged.m2 * merged.v2) / (merged.m1 + merged.m2);
      merged.p1 = merged.m1 * merged.v1;
      merged.p2 = merged.m2 * merged.v2;
      merged.v1After = Math.round(vFinal * 100) / 100;
      merged.v2After = Math.round(vFinal * 100) / 100;
    }
    if (lab.simType === 'projectile' && merged.v0 && merged.deg) {
      const rad = (merged.deg * Math.PI) / 180;
      merged.vx = Math.round(merged.v0 * Math.cos(rad) * 10) / 10;
      merged.vy = Math.round(merged.v0 * Math.sin(rad) * 10) / 10;
    }
    return merged;
  }, [lab, sliderValues]);

  const diffMeta = DIFFICULTIES.find((d) => d.id === lab?.difficulty) || DIFFICULTIES[1];

  const handleSliderChange = (key, val) => {
    setSliderValues((prev) => ({ ...prev, [key]: Number(val) }));
  };

  const handleRun = () => {
    canvasRef.current?.runSimulation();
  };

  const handleReset = () => {
    const defaults = {};
    for (const s of lab?.sliders || []) {
      defaults[s.key] = s.defaultValue;
    }
    setSliderValues(defaults);
    canvasRef.current?.resetSimulation();
  };

  const handleCheckAnswer = (e) => {
    e.preventDefault();
    if (!lab || checkState === 'correct') return;
    const parsed = Number(String(userAnswer).replace(',', '.').trim());
    if (!Number.isFinite(parsed)) return;

    const tol = lab.tolerance ?? 0.2;
    const isOk = Math.abs(parsed - lab.targetValue) <= tol;
    setCheckState(isOk ? 'correct' : 'wrong');

    if (isOk) {
      setConfettiKey((k) => k + 1);
      onLabSolved?.(diffMeta.points);
    }
  };

  if (isLoading && !lab) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-navy p-8 text-center text-slate-300">
        Laboratoriya stendi tayyorlanmoqda...
      </div>
    );
  }

  return (
    <div className="animate-card-enter relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Left 70% (8/12 cols): High-FPS Simulation + Lab Task Card */}
      <div className="lg:col-span-8 flex flex-col gap-4 min-w-0">
        <div className="rounded-2xl border border-slate-800 bg-navy/95 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-matte border border-slate-700 text-xs font-medium text-slate-200">
              <BookMarked className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
              <span>
                Manba: Innova to‘plam 2023 • {lab?.topicId}-mavzu, {lab?.problemNumber}-laboratoriya
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${diffMeta.badgeClass}`}>
                {diffMeta.label}
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-matte border border-slate-700 text-gold">
                +{diffMeta.points} ball
              </span>
            </div>
          </div>

          <div className="text-sm sm:text-base leading-relaxed text-crisp font-medium">
            <MathText text={lab?.questionHtml || ''} />
          </div>
        </div>

        <PhysicsCanvas
          ref={canvasRef}
          problem={lab}
          liveSimParams={liveSimParams}
          answerState={checkState}
          heightClass="h-[340px] sm:h-[420px]"
        />

        {checkState !== 'idle' && lab?.solutionSteps && (
          <section className="animate-card-enter rounded-2xl border border-gold/35 bg-navy/95 p-4 sm:p-5 space-y-3">
            <h4 className="text-sm font-bold text-gold">Laboratoriya yechimi va nazorati</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {lab.solutionSteps.map((st, idx) => (
                <div key={idx} className="rounded-xl border border-slate-800 bg-matte p-3">
                  <div className="text-xs font-semibold text-amber-300 mb-1">{st.title}</div>
                  <PureTex tex={st.tex} displayMode={true} className="text-xs sm:text-sm text-crisp overflow-x-auto" />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Right 30% (4/12 cols): Sliders, Formula Card, Answer Input & Controls */}
      <aside className="lg:col-span-4 flex flex-col gap-4">
        {/* Formula Card */}
        <section className="rounded-2xl border border-slate-800 bg-navy/95 p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-gold">Asosiy formula</h3>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-300 hover:text-sky-200"
            >
              <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{showHint ? 'Yashirish' : 'Maslahat'}</span>
            </button>
          </div>
          <div className="rounded-xl border border-slate-800 bg-matte p-3 overflow-x-auto">
            <PureTex tex={lab?.formulaTex || ''} displayMode={true} className="text-sm text-crisp" />
          </div>
          {showHint && lab?.labHint && (
            <div className="animate-card-enter rounded-xl border border-sky-500/35 bg-sky-950/35 p-2.5 text-xs text-sky-100 leading-relaxed">
              <MathText text={lab.labHint} />
            </div>
          )}
        </section>

        {/* Interactive Parameter Sliders */}
        <section className="rounded-2xl border border-slate-800 bg-navy/95 p-4 space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
            <SlidersHorizontal className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
            Tajriba parametrlari
          </h3>

          {(lab?.sliders || []).length === 0 ? (
            <p className="text-xs text-slate-400">
              Ushbu mavzu uchun parametrlar masala shartiga muvofiq avtomatik sozlangan.
            </p>
          ) : (
            <div className="space-y-3.5">
              {lab.sliders.map((s) => {
                const val = sliderValues[s.key] ?? s.defaultValue;
                const pct = ((val - s.min) / Math.max(1e-6, s.max - s.min)) * 100;
                return (
                  <div key={s.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor={`slider-${s.key}`} className="font-medium text-slate-200">
                        {s.label}
                      </label>
                      <span className="font-mono font-bold text-gold">
                        {val} {s.unit}
                      </span>
                    </div>
                    <input
                      id={`slider-${s.key}`}
                      type="range"
                      min={s.min}
                      max={s.max}
                      step={s.step}
                      value={val}
                      aria-valuetext={`${val} ${s.unit}`}
                      onChange={(e) => handleSliderChange(s.key, e.target.value)}
                      style={{ '--slider-progress': `${pct}%` }}
                      className="innova-slider w-full"
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Simulation Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleRun}
              className="interactive-press min-h-[42px] px-3 rounded-xl bg-gold hover:bg-amber-400 text-matte font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md shadow-amber-500/15"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              <span>Ishga tushirish</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="interactive-press min-h-[42px] px-3 rounded-xl border border-slate-700 bg-matte hover:border-gold/60 text-slate-200 font-semibold text-xs sm:text-sm flex items-center justify-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Qayta urinish</span>
            </button>
          </div>
        </section>

        {/* Numeric Open Answer Verification */}
        <section className="rounded-2xl border border-slate-800 bg-navy/95 p-4 space-y-3">
          <form onSubmit={handleCheckAnswer} className="space-y-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="open-lab-answer" className="text-xs font-semibold text-slate-200">
                {lab?.targetLabel || 'Natijani kiriting'} ({lab?.unit || 'birlik'})
              </label>
              <div className="flex gap-2">
                <input
                  id="open-lab-answer"
                  type="text"
                  inputMode="decimal"
                  required
                  value={userAnswer}
                  onChange={(e) => setUserAnswer(e.target.value)}
                  disabled={checkState === 'correct'}
                  placeholder="Masalan: 4.0"
                  className="flex-1 min-w-0 min-h-[44px] px-3.5 rounded-xl bg-matte border border-slate-700 text-sm font-mono text-crisp placeholder:text-slate-500 focus:border-gold"
                />
                <button
                  type="submit"
                  disabled={checkState === 'correct'}
                  className="interactive-press px-4 min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-matte font-bold text-xs sm:text-sm disabled:opacity-50"
                >
                  Tekshirish
                </button>
              </div>
            </div>
          </form>

          {checkState === 'correct' && (
            <div className="animate-card-enter rounded-xl border border-emerald-500/50 bg-emerald-500/15 p-3 text-xs text-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                To‘g‘ri! ({lab?.targetValue} {lab?.unit}) +{diffMeta.points} ball qo‘shildi.
              </span>
            </div>
          )}

          {checkState === 'wrong' && (
            <div className="animate-wrong-shake rounded-xl border border-rose-500/50 bg-rose-500/15 p-3 text-xs text-rose-200 flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Natija mos kelmadi. Slayderlar yordamida tajribani tekshirib qayta kiriting.
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onNextLab}
            disabled={isLoading}
            className="interactive-press w-full min-h-[42px] px-4 rounded-xl border border-gold/50 bg-gold/10 hover:bg-gold/20 text-amber-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-2"
          >
            <span>Keyingi laboratoriya</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </section>
      </aside>
    </div>
  );
}
