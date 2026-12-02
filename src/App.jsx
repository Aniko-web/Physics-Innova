import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  ClipboardCheck,
  Flame,
  FlaskConical,
  LogOut,
  Menu,
  Trophy,
} from 'lucide-react';
import { DIFFICULTIES, findTopicMeta } from './data/innovaCatalog.js';
import { generateSession, isGeminiConfigured } from './services/aiGenerator.js';
import {
  fetchGlobalLeaderboard,
  fetchOrCreateProfile,
  getLocalUser,
  isSupabaseConfigured,
  saveLocalLeaderboardEntry,
  setLocalUser,
  supabase,
  updateProfileScore,
} from './services/supabaseClient.js';
import { TocSidebar } from './components/TocSidebar.jsx';
import { ControlBar } from './components/ControlBar.jsx';
import { ProblemCard } from './components/ProblemCard.jsx';
import { PhysicsCanvas } from './components/PhysicsCanvas.jsx';
import { OpenLabView } from './components/OpenLabView.jsx';
import { QuizSummaryCard } from './components/QuizSummaryCard.jsx';
import { AuthDialog } from './components/AuthDialog.jsx';
import { LeaderboardDialog } from './components/LeaderboardDialog.jsx';

export default function App() {
  const [topicId, setTopicId] = useState(26);
  const [difficulty, setDifficulty] = useState('orta');
  const [activeMode, setActiveMode] = useState('quiz_10'); // 'quiz_10' | 'open_lab'

  // Quiz 10-question session state
  const [quizProblems, setQuizProblems] = useState([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizResults, setQuizResults] = useState([]);
  const [quizFinished, setQuizFinished] = useState(false);
  const [selectedLetter, setSelectedLetter] = useState(null);
  const [problemKey, setProblemKey] = useState(0);

  // Open Lab state
  const [openLab, setOpenLab] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [sessionMeta, setSessionMeta] = useState({ via: 'local', engineSource: 'math-engine' });

  // Auth & Leaderboard state
  const [userProfile, setUserProfile] = useState(() => getLocalUser());
  const [leaderboard, setLeaderboard] = useState([]);
  const [isRefreshingBoard, setIsRefreshingBoard] = useState(false);
  const [streak, setStreak] = useState(0);
  const [scorePopup, setScorePopup] = useState(null);

  const [isMobileTocOpen, setIsMobileTocOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isLeaderboardOpen, setIsLeaderboardOpen] = useState(false);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const generatingRef = useRef(false);
  const topicMeta = useMemo(() => findTopicMeta(topicId) || findTopicMeta(26), [topicId]);
  const currentProblem = quizProblems[quizIndex] || null;

  const answerState = useMemo(() => {
    if (!selectedLetter || !currentProblem) return 'idle';
    return selectedLetter === currentProblem.correctLetter ? 'correct' : 'wrong';
  }, [selectedLetter, currentProblem]);

  const refreshLeaderboard = useCallback(async () => {
    setIsRefreshingBoard(true);
    try {
      const rows = await fetchGlobalLeaderboard();
      setLeaderboard(rows);
    } finally {
      setIsRefreshingBoard(false);
    }
  }, []);

  // Initialize Supabase Auth & Realtime Leaderboard
  useEffect(() => {
    let channel = null;

    const initAuth = async () => {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data?.session?.user) {
          const prof = await fetchOrCreateProfile(data.session.user);
          setUserProfile(prof);
          setIsAuthOpen(false);
        } else {
          setIsAuthOpen(true);
        }

        const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
          if (session?.user) {
            const prof = await fetchOrCreateProfile(session.user);
            setUserProfile(prof);
            setIsAuthOpen(false);
            refreshLeaderboard();
          } else {
            setUserProfile(null);
            setIsAuthOpen(true);
          }
        });

        channel = supabase
          .channel('public:profiles')
          .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
            refreshLeaderboard();
          })
          .subscribe();

        return () => {
          sub?.subscription?.unsubscribe();
        };
      }

      // Local demo auth check
      const local = getLocalUser();
      if (!local) {
        setIsAuthOpen(true);
      } else {
        setUserProfile(local);
        saveLocalLeaderboardEntry(local);
      }
      return undefined;
    };

    initAuth();
    refreshLeaderboard();

    return () => {
      if (channel && supabase) supabase.removeChannel(channel);
    };
  }, [refreshLeaderboard]);

  const loadSession = useCallback(async (targetTopicId, targetDifficulty, targetMode) => {
    if (generatingRef.current) return;
    generatingRef.current = true;
    setIsGenerating(true);

    try {
      const res = await generateSession({
        topicId: targetTopicId,
        difficulty: targetDifficulty,
        mode: targetMode,
      });

      setSessionMeta({ via: res.via, engineSource: res.engineSource });

      if (targetMode === 'open_lab') {
        setOpenLab(res.lab);
        setSrAnnouncement(`${targetTopicId}-mavzu bo'yicha Ochiq Laboratoriya yuklandi.`);
      } else {
        setQuizProblems(res.problems || []);
        setQuizIndex(0);
        setQuizResults([]);
        setQuizFinished(false);
        setSelectedLetter(null);
        setProblemKey((k) => k + 1);
        setSrAnnouncement(`${targetTopicId}-mavzu bo'yicha 10 ta savolli test sessiyasi yaratildi.`);
      }
    } finally {
      generatingRef.current = false;
      setIsGenerating(false);
    }
  }, []);

  useEffect(() => {
    loadSession(26, 'orta', 'quiz_10');
  }, [loadSession]);

  const recordScore = useCallback(
    async ({ scoreDelta, solvedDelta, correctDelta }) => {
      if (scoreDelta > 0) {
        setScorePopup({ key: Date.now(), points: scoreDelta });
      }
      if (!userProfile) return;

      const updatedLocal = {
        ...userProfile,
        total_score: (userProfile.total_score || 0) + scoreDelta,
        solved_count: (userProfile.solved_count || 0) + solvedDelta,
        correct_count: (userProfile.correct_count || 0) + correctDelta,
      };
      setUserProfile(updatedLocal);

      if (isSupabaseConfigured && supabase) {
        const remote = await updateProfileScore(userProfile.id, { scoreDelta, solvedDelta, correctDelta });
        if (remote) setUserProfile(remote);
      } else {
        setLocalUser(updatedLocal);
        saveLocalLeaderboardEntry(updatedLocal);
      }
      refreshLeaderboard();
    },
    [userProfile, refreshLeaderboard]
  );

  const handleSelectOption = useCallback(
    (letter) => {
      if (selectedLetter || !currentProblem || isGenerating) return;
      setSelectedLetter(letter);

      const isCorrect = letter === currentProblem.correctLetter;
      const diffMeta = DIFFICULTIES.find((d) => d.id === currentProblem.difficulty) || DIFFICULTIES[1];
      const delta = isCorrect ? diffMeta.points : 0;

      if (isCorrect) setStreak((s) => s + 1);
      else setStreak(0);

      setQuizResults((prev) => [
        ...prev,
        { index: quizIndex + 1, isCorrect, pointsEarned: delta },
      ]);

      recordScore({ scoreDelta: delta, solvedDelta: 1, correctDelta: isCorrect ? 1 : 0 });
    },
    [selectedLetter, currentProblem, isGenerating, quizIndex, recordScore]
  );

  const handleNextQuizQuestion = useCallback(() => {
    if (quizIndex + 1 < quizProblems.length) {
      setQuizIndex((i) => i + 1);
      setSelectedLetter(null);
      setProblemKey((k) => k + 1);
    } else {
      setQuizFinished(true);
    }
  }, [quizIndex, quizProblems.length]);

  const handleSelectTopic = (id) => {
    setTopicId(id);
    loadSession(id, difficulty, activeMode);
  };

  const handleSelectDifficulty = (diff) => {
    if (diff === difficulty) return;
    setDifficulty(diff);
    loadSession(topicId, diff, activeMode);
  };

  const handleSwitchMode = (mode) => {
    if (mode === activeMode) return;
    setActiveMode(mode);
    loadSession(topicId, difficulty, mode);
  };

  const handleLocalAuth = (profile) => {
    setLocalUser(profile);
    saveLocalLeaderboardEntry(profile);
    setUserProfile(profile);
    setIsAuthOpen(false);
    refreshLeaderboard();
  };

  const handleLogout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      setLocalUser(null);
      setUserProfile(null);
      setIsAuthOpen(true);
    }
  };

  // Keyboard shortcuts for Quiz Mode
  useEffect(() => {
    const onKeyDown = (e) => {
      if (isAuthOpen || isLeaderboardOpen || activeMode !== 'quiz_10' || quizFinished) return;
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      const keyMap = { a: 'A', b: 'B', c: 'C', d: 'D', e: 'E', '1': 'A', '2': 'B', '3': 'C', '4': 'D', '5': 'E' };
      const mapped = keyMap[e.key.toLowerCase()];
      if (mapped && !selectedLetter && currentProblem) {
        handleSelectOption(mapped);
      } else if (e.key === 'Enter' && selectedLetter && !isGenerating) {
        handleNextQuizQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isAuthOpen,
    isLeaderboardOpen,
    activeMode,
    quizFinished,
    selectedLetter,
    currentProblem,
    isGenerating,
    handleSelectOption,
    handleNextQuizQuestion,
  ]);

  const engineLabel =
    sessionMeta.engineSource === 'gemini-ai'
      ? `Gemini AI (${sessionMeta.via === 'backend' ? 'Backend' : 'Direct'})`
      : isGeminiConfigured()
        ? 'Matematik + AI tayyor'
        : 'Matematik Engine';

  return (
    <div className="min-h-screen flex flex-col bg-matte text-crisp antialiased selection:bg-gold/30 selection:text-crisp">
      <div className="sr-only" aria-live="polite" role="status">
        {srAnnouncement}
      </div>

      {/* Top Academic Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-navy/95 backdrop-blur-md">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileTocOpen(true)}
              className="lg:hidden interactive-press inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl border border-slate-700 bg-matte text-crisp hover:border-gold/70"
              aria-label="Mundarijani ochish"
              aria-expanded={isMobileTocOpen}
              aria-controls="toc-sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-gold/15 border border-gold/40 flex items-center justify-center shrink-0">
                <Atom className="w-5 h-5 text-gold" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight text-crisp truncate">
                  Innova Physics <span className="text-gold">AI Lab</span>
                </h1>
                <p className="hidden sm:block text-xs text-slate-400 truncate">
                  Sardor Berdiyev • “Innova to‘plam 2023” Full-Stack Laboratoriya
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border border-slate-700 bg-matte text-slate-300">
              <span
                className={`w-2 h-2 rounded-full ${
                  sessionMeta.engineSource === 'gemini-ai' ? 'bg-sky-400 animate-pulse' : 'bg-emerald-400'
                }`}
              />
              <span>{engineLabel}</span>
            </span>

            {streak >= 2 && (
              <span className="animate-card-enter hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold border border-orange-500/40 bg-orange-500/15 text-orange-300">
                <Flame className="w-3.5 h-3.5 text-orange-400" aria-hidden="true" />
                {streak} ketma-ket
              </span>
            )}

            <button
              type="button"
              onClick={() => setIsAuthOpen(true)}
              className="interactive-press inline-flex items-center gap-2 px-3 min-h-[40px] rounded-xl border border-slate-700 bg-matte hover:border-gold/60 text-xs sm:text-sm font-medium text-crisp"
            >
              <span className="w-2 h-2 rounded-full bg-gold shrink-0" />
              <span className="max-w-[110px] sm:max-w-[170px] truncate">
                {userProfile ? `${userProfile.full_name} • ${userProfile.group_name}` : 'Kirish'}
              </span>
            </button>

            {userProfile && (
              <button
                type="button"
                onClick={handleLogout}
                title="Tizimdan chiqish"
                aria-label="Tizimdan chiqish"
                className="interactive-press min-w-[40px] min-h-[40px] rounded-xl border border-slate-700 bg-matte hover:border-rose-500/60 text-slate-300 hover:text-rose-300 flex items-center justify-center"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  refreshLeaderboard();
                  setIsLeaderboardOpen(true);
                }}
                className="interactive-press inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-xl bg-gold/15 border border-gold/50 hover:bg-gold/25 text-xs sm:text-sm font-semibold text-amber-200"
              >
                <Trophy className="w-4 h-4 text-gold" aria-hidden="true" />
                <span className="font-mono">{userProfile?.total_score || 0} ball</span>
              </button>

              {scorePopup && (
                <span
                  key={scorePopup.key}
                  aria-hidden="true"
                  className="animate-score-float pointer-events-none absolute -bottom-6 right-2 text-xs font-mono font-extrabold text-emerald-400"
                >
                  +{scorePopup.points}
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Layout */}
      <div className="flex-1 max-w-[1600px] w-full mx-auto flex relative">
        <TocSidebar
          activeTopicId={topicId}
          onSelectTopic={handleSelectTopic}
          isMobileOpen={isMobileTocOpen}
          onCloseMobile={() => setIsMobileTocOpen(false)}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 flex flex-col gap-5">
          <ControlBar
            topicMeta={topicMeta}
            difficulty={difficulty}
            onSelectDifficulty={handleSelectDifficulty}
            onGenerate={() => loadSession(topicId, difficulty, activeMode)}
            isGenerating={isGenerating}
            isAnswered={activeMode === 'quiz_10' ? Boolean(selectedLetter) : false}
          />

          {/* Two Dedicated Mode Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 pb-1">
            <div role="tablist" aria-label="O'quv rejimlari" className="flex items-center gap-2 overflow-x-auto">
              <button
                type="button"
                role="tab"
                id="tab-quiz-10"
                aria-selected={activeMode === 'quiz_10'}
                onClick={() => handleSwitchMode('quiz_10')}
                className={`mode-tab interactive-press px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors ${
                  activeMode === 'quiz_10'
                    ? 'text-gold bg-navy/80'
                    : 'text-slate-400 hover:text-crisp hover:bg-navy/40'
                }`}
              >
                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                <span>Test Mashg‘uloti (10 ta savol)</span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-open-lab"
                aria-selected={activeMode === 'open_lab'}
                onClick={() => handleSwitchMode('open_lab')}
                className={`mode-tab interactive-press px-4 py-2.5 rounded-t-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors ${
                  activeMode === 'open_lab'
                    ? 'text-gold bg-navy/80'
                    : 'text-slate-400 hover:text-crisp hover:bg-navy/40'
                }`}
              >
                <FlaskConical className="w-4 h-4" aria-hidden="true" />
                <span>Ochiq Laboratoriya Savollari</span>
              </button>
            </div>

            {activeMode === 'quiz_10' && quizProblems.length > 0 && !quizFinished && (
              <div className="flex items-center gap-2 text-xs font-mono text-slate-300 px-2 pb-1">
                <span>Savol:</span>
                <span className="px-2 py-0.5 rounded-md bg-navy border border-slate-700 font-bold text-gold">
                  {quizIndex + 1}/{quizProblems.length}
                </span>
              </div>
            )}
          </div>

          {/* TAB 1: 10-Question Adaptive Test Mode */}
          {activeMode === 'quiz_10' && (
            <div role="tabpanel" aria-labelledby="tab-quiz-10" className="space-y-5">
              {/* 10-step visual progress tracker */}
              {quizProblems.length > 0 && !quizFinished && (
                <div className="grid grid-cols-10 gap-1.5" aria-label="Test jarayoni">
                  {quizProblems.map((_, idx) => {
                    const res = quizResults[idx];
                    const isCurrent = idx === quizIndex;
                    let barColor = 'bg-slate-800';
                    if (res) barColor = res.isCorrect ? 'bg-emerald-500' : 'bg-rose-500';
                    else if (isCurrent) barColor = 'bg-gold animate-pulse';

                    return (
                      <div
                        key={idx}
                        title={`${idx + 1}-savol`}
                        className={`h-2 rounded-full transition-all duration-300 ${barColor}`}
                      />
                    );
                  })}
                </div>
              )}

              {quizFinished ? (
                <QuizSummaryCard
                  results={quizResults}
                  topicMeta={topicMeta}
                  onRestart={() => loadSession(topicId, difficulty, 'quiz_10')}
                />
              ) : (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                  <ProblemCard
                    problem={currentProblem}
                    problemKey={`${problemKey}-${quizIndex}`}
                    isGenerating={isGenerating}
                    selectedLetter={selectedLetter}
                    onSelectOption={handleSelectOption}
                    onNextProblem={handleNextQuizQuestion}
                  />

                  <div className="xl:col-span-5">
                    <PhysicsCanvas problem={currentProblem} answerState={answerState} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Open Lab Interactive Questions */}
          {activeMode === 'open_lab' && (
            <div role="tabpanel" aria-labelledby="tab-open-lab">
              <OpenLabView
                lab={openLab}
                isLoading={isGenerating}
                onNextLab={() => loadSession(topicId, difficulty, 'open_lab')}
                onLabSolved={(pts) => recordScore({ scoreDelta: pts, solvedDelta: 1, correctDelta: 1 })}
              />
            </div>
          )}
        </main>
      </div>

      <footer className="border-t border-slate-800/80 bg-navy/60 py-3 px-4 sm:px-6 text-xs text-slate-400">
        <div className="max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2">
          <span>Innova Physics AI Lab — Full-Stack Fizika Platformasi (React + Express + Supabase + Gemini AI)</span>
          <span>
            Asos: Sardor Berdiyev, <cite className="not-italic text-slate-300">“Innova to‘plam 2023”</cite>
          </span>
        </div>
      </footer>

      <AuthDialog
        isOpen={isAuthOpen}
        userProfile={userProfile}
        onLocalAuth={handleLocalAuth}
        onClose={() => setIsAuthOpen(false)}
      />

      <LeaderboardDialog
        isOpen={isLeaderboardOpen}
        entries={leaderboard}
        currentUserId={userProfile?.id}
        onRefresh={refreshLeaderboard}
        isRefreshing={isRefreshingBoard}
        onClose={() => setIsLeaderboardOpen(false)}
      />
    </div>
  );
}
