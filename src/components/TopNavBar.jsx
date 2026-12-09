import React from 'react';
import {
  Atom,
  FlaskConical,
  Gauge,
  Presentation,
  Trophy,
  User,
} from 'lucide-react';

export function TopNavBar({
  topicMeta,
  activeView,
  onChangeView,
  difficulty,
  onSelectDifficulty,
  ecoMode,
  onToggleEco,
  isPlaying,
  onTogglePlay,
  userProfile,
  scorePopup,
  onOpenLeaderboard,
  onOpenAuth,
}) {
  const standaloneTools = [
    { id: 'open_lab', label: 'Ochiq Lab', icon: FlaskConical },
    { id: 'teacher', label: 'Doska', icon: Presentation },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#07090E]/80 backdrop-blur-xl">
      <div className="max-w-[1680px] mx-auto px-3 sm:px-6 h-15 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand + Active Topic */}
        <button
          type="button"
          onClick={() => onChangeView('catalog')}
          className="flex items-center gap-2.5 min-w-0 text-left group"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
            <Atom className="w-5 h-5 text-amber-400" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-sm sm:text-base font-bold tracking-tight text-crisp whitespace-nowrap">
              Innova Physics <span className="text-amber-400">AI Lab</span>
            </span>
            <span className="hidden md:inline text-white/25">|</span>
            <span className="hidden md:inline text-sm font-medium text-amber-300/90 truncate max-w-[230px]">
              {topicMeta?.title || 'Kosmik tezliklar'}
            </span>
          </div>
        </button>

        {/* Center: Standalone Lab & Doska Workspaces */}
        <div aria-label="Alohida ish rejimlari" className="flex items-center gap-1.5">
          {standaloneTools.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(active ? 'catalog' : item.id)}
                className={`interactive-press px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border transition-all ${
                  active
                    ? 'border-sky-400/50 bg-sky-500/15 text-sky-200 shadow-sm'
                    : 'glass-pill text-slate-300 hover:text-crisp hover:border-white/25'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Eco 3D mode toggle for weak screens */}
          <button
            type="button"
            onClick={onToggleEco}
            title={ecoMode ? 'Tejamkor 3D yoqilgan (kuchsiz qurilmalar uchun)' : 'Yuqori sifatli 3D'}
            className={`interactive-press hidden sm:inline-flex items-center gap-1 px-2.5 h-9 rounded-xl text-[11px] font-semibold border transition-colors ${
              ecoMode
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'glass-pill text-slate-300 hover:text-crisp'
            }`}
          >
            <Gauge className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">{ecoMode ? 'Tejamkor' : 'Avto 3D'}</span>
          </button>

          {/* Leaderboard */}
          <div className="relative">
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="interactive-press inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl glass-pill hover:border-amber-400/45 text-xs font-semibold text-amber-200"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              <span className="font-mono">{userProfile?.total_score || 0}</span>
            </button>
            {scorePopup && (
              <span
                key={scorePopup.key}
                aria-hidden="true"
                className="animate-score-float pointer-events-none absolute -bottom-6 right-1 text-xs font-mono font-extrabold text-emerald-400"
              >
                +{scorePopup.points}
              </span>
            )}
          </div>

          {/* User Profile */}
          <button
            type="button"
            onClick={onOpenAuth}
            aria-label="O'quvchi profili"
            className="interactive-press inline-flex items-center gap-1.5 px-2.5 h-9 rounded-xl glass-pill hover:border-amber-400/45 text-xs font-medium text-crisp"
          >
            <User className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            <span className="hidden md:inline max-w-[100px] truncate">
              {userProfile?.full_name || 'Kirish'}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
