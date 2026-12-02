import React, { useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Eye, EyeOff } from 'lucide-react';
import { PhysicsCanvasEngine } from './physicsRenderer.js';

export const PhysicsCanvas = React.forwardRef(function PhysicsCanvas(
  { problem, answerState, liveSimParams, heightClass = 'h-[320px] sm:h-[360px]', autoPlay = true },
  ref
) {
  const canvasRef = useRef(null);
  const engineRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [speed, setSpeed] = useState(1);
  const [showVectors, setShowVectors] = useState(true);
  const [phaseLabel, setPhaseLabel] = useState('');
  const [liveTelemetry, setLiveTelemetry] = useState(null);

  useEffect(() => {
    if (!canvasRef.current) return undefined;
    const engine = new PhysicsCanvasEngine(
      canvasRef.current,
      (phase) => setPhaseLabel(phase),
      (tel) => setLiveTelemetry(tel)
    );
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (engineRef.current && problem) {
      engineRef.current.setProblem(problem, autoPlay);
      setIsPlaying(autoPlay);
      setPhaseLabel('');
    }
  }, [problem, autoPlay]);

  useEffect(() => {
    if (engineRef.current && liveSimParams) {
      engineRef.current.updateLiveParams(liveSimParams, isPlaying);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveSimParams]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setAnswerState(answerState);
    }
  }, [answerState]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setSpeed(speed);
    }
  }, [speed]);

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setShowVectors(showVectors);
    }
  }, [showVectors]);

  useImperativeHandle(ref, () => ({
    runSimulation: () => {
      if (!engineRef.current) return;
      engineRef.current.replay();
      setIsPlaying(true);
    },
    resetSimulation: () => {
      if (!engineRef.current) return;
      engineRef.current.replay();
      engineRef.current.isPlaying = false;
      setIsPlaying(false);
    },
  }));

  const telemetryCards = useMemo(() => {
    if (liveTelemetry) {
      return Object.entries(liveTelemetry)
        .filter(([k]) => k !== 'conservation')
        .map(([label, value]) => ({ label, value }));
    }
    if (!problem) return [];
    const p = problem.simParams || {};
    return Object.entries(p)
      .filter(([k]) => !['mode', 'subMode', 'unknownField', 'expr', 'answer', 'targetV'].includes(k))
      .slice(0, 6)
      .map(([k, v]) => ({ label: k, value: String(v) }));
  }, [liveTelemetry, problem]);

  return (
    <section
      aria-label="Interaktiv fizik simulyatsiya"
      className="animate-card-enter rounded-2xl border border-slate-800 bg-navy/95 p-4 sm:p-5 flex flex-col gap-4 shadow-xl shadow-black/25"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-bold text-crisp flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" aria-hidden="true" />
            Jonli Fizik Simulyatsiya
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {problem?.simType === 'collision' && phaseLabel
              ? `Bosqich: ${phaseLabel}`
              : 'Haqiqiy vaqt Nyuton integratori va vektor modeli'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex rounded-lg border border-slate-700 bg-matte p-0.5" role="group" aria-label="Simulyatsiya tezligi">
            {[0.5, 1, 2].map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2 py-1 rounded-md text-[11px] font-mono font-semibold transition-colors ${
                  speed === s ? 'bg-gold text-matte' : 'text-slate-400 hover:text-crisp'
                }`}
              >
                {s}×
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowVectors((v) => !v)}
            title={showVectors ? 'Vektorlarni yashirish' : "Vektorlarni ko'rsatish"}
            aria-label={showVectors ? 'Vektorlarni yashirish' : "Vektorlarni ko'rsatish"}
            className="interactive-press px-2.5 min-h-[34px] rounded-lg border border-slate-700 bg-matte hover:border-gold/60 text-xs text-slate-200 flex items-center gap-1"
          >
            {showVectors ? <Eye className="w-3.5 h-3.5 text-sky-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (!engineRef.current) return;
              setIsPlaying(engineRef.current.togglePlay());
            }}
            className="interactive-press px-2.5 min-h-[34px] rounded-lg border border-slate-700 bg-matte hover:border-gold/60 text-xs font-semibold text-slate-200 flex items-center gap-1"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{isPlaying ? 'Pauza' : 'Davom'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (!engineRef.current) return;
              engineRef.current.replay();
              setIsPlaying(true);
            }}
            className="interactive-press px-2.5 min-h-[34px] rounded-lg border border-slate-700 bg-matte hover:border-gold/60 text-xs font-semibold text-slate-200 flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Qayta</span>
          </button>
        </div>
      </div>

      <div className="relative w-full rounded-xl overflow-hidden border border-slate-800 bg-matte">
        <canvas
          ref={canvasRef}
          className={`block w-full ${heightClass}`}
          aria-label="Masalaga mos interaktiv fizik animatsiya"
        />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {telemetryCards.map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-800 bg-matte px-3 py-2">
            <div className="text-[11px] text-slate-400 truncate">{item.label}</div>
            <div className="text-xs sm:text-sm font-mono font-semibold text-crisp mt-0.5 truncate">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
});
