import React, { useMemo, useState } from 'react';
import { BookOpen, Search, Sparkles, X, ChevronRight } from 'lucide-react';
import { FEATURED_TOPICS, INNOVA_TOC } from '../data/innovaCatalog.js';

export function TocSidebar({
  activeTopicId,
  onSelectTopic,
  isMobileOpen,
  onCloseMobile,
}) {
  const [query, setQuery] = useState('');

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return INNOVA_TOC;

    return INNOVA_TOC.map((chapter) => {
      const chapterMatches = chapter.title.toLowerCase().includes(q);
      const matchingTopics = chapterMatches
        ? chapter.topics
        : chapter.topics.filter(
            (t) =>
              t.title.toLowerCase().includes(q) ||
              String(t.id).includes(q) ||
              String(t.page).includes(q)
          );
      return { ...chapter, topics: matchingTopics };
    }).filter((ch) => ch.topics.length > 0);
  }, [query]);

  return (
    <>
      {isMobileOpen && (
        <div
          onClick={onCloseMobile}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-matte/75 backdrop-blur-sm lg:hidden transition-opacity duration-200"
        />
      )}

      <aside
        id="toc-sidebar"
        aria-label="Innova to'plam 2023 mundarijasi"
        className={`fixed lg:sticky top-16 left-0 z-40 lg:z-10 w-80 max-w-[88vw] h-[calc(100vh-4rem)] bg-navy/98 border-r border-slate-800/90 flex flex-col transition-transform duration-250 ease-out ${
          isMobileOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-4 border-b border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-gold flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                Innova to‘plam 2023
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                15 bo‘lim • 145 mavzu (Sardor Berdiyev)
              </p>
            </div>

            <button
              type="button"
              onClick={onCloseMobile}
              className="lg:hidden min-w-[36px] min-h-[36px] rounded-lg border border-slate-700 text-slate-300 hover:text-crisp flex items-center justify-center interactive-press"
              aria-label="Mundarijani yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Search input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Mavzu, raqam yoki bet..."
              aria-label="Mundarijadan mavzu qidirish"
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-matte border border-slate-800 text-xs text-crisp placeholder:text-slate-500 focus:border-gold/70 transition-colors"
            />
          </div>

          {/* Featured quick-jump chips */}
          {!query && (
            <div className="space-y-1.5">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-gold" aria-hidden="true" />
                Top laboratoriyalar
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FEATURED_TOPICS.slice(0, 6).map((t) => {
                  const active = t.id === activeTopicId;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        onSelectTopic(t.id);
                        onCloseMobile();
                      }}
                      className={`interactive-press px-2 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                        active
                          ? 'bg-gold text-matte border-gold font-bold'
                          : 'bg-matte/90 text-slate-300 border-slate-800 hover:border-gold/60 hover:text-amber-200'
                      }`}
                    >
                      {t.id}-mavzu
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <nav aria-label="Boblar va mavzular" className="flex-1 overflow-y-auto p-3 space-y-2">
          {filteredChapters.length === 0 ? (
            <div className="text-center py-8 px-3 text-xs text-slate-400">
              “{query}” bo‘yicha mavzu topilmadi.
            </div>
          ) : (
            filteredChapters.map((chapter) => {
              const containsActive = chapter.topics.some((t) => t.id === activeTopicId);
              const defaultOpen = Boolean(query) || containsActive || chapter.id === 'dinamika';

              return (
                <details
                  key={`${chapter.id}-${query ? 's' : 'n'}`}
                  open={defaultOpen}
                  className="group rounded-xl border border-slate-800/80 bg-matte/60 overflow-hidden transition-colors hover:border-slate-700/80"
                >
                  <summary className="cursor-pointer select-none px-3 py-2.5 flex items-center justify-between gap-2 text-xs font-bold uppercase tracking-wide text-slate-300 hover:text-crisp hover:bg-slate-800/40 transition-colors">
                    <span className="truncate">{chapter.title}</span>
                    <ChevronRight
                      className="chevron-icon w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200"
                      aria-hidden="true"
                    />
                  </summary>

                  <ul className="px-2 pb-2 space-y-1">
                    {chapter.topics.map((topic) => {
                      const isSelected = topic.id === activeTopicId;
                      return (
                        <li key={topic.id}>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectTopic(topic.id);
                              onCloseMobile();
                            }}
                            className={`interactive-press w-full text-left px-2.5 py-2 rounded-lg text-xs flex items-start justify-between gap-2 min-h-[38px] border transition-colors ${
                              isSelected
                                ? 'bg-gold/15 text-amber-200 border-gold/50 font-semibold shadow-sm'
                                : 'text-slate-300 hover:bg-slate-800/60 hover:text-crisp border-transparent'
                            }`}
                          >
                            <span className="flex items-start gap-2 min-w-0">
                              <span
                                className={`font-mono text-[11px] shrink-0 mt-0.5 ${
                                  isSelected ? 'text-gold font-bold' : 'text-slate-500'
                                }`}
                              >
                                {topic.id}.
                              </span>
                              <span className="leading-snug">{topic.title}</span>
                            </span>

                            <span className="flex items-center gap-1 shrink-0">
                              {topic.featured && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-gold text-matte">
                                  {topic.badge || 'Lab'}
                                </span>
                              )}
                              <span className="text-[10px] font-mono text-slate-500">{topic.page}-b</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </details>
              );
            })
          )}
        </nav>
      </aside>
    </>
  );
}
