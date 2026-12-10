// ═══════════════════════════════════════════════════════════════
// ARCADE OS — Home Dashboard v3.0
// KINETIC WORKSTATION // TRUE TRANSLUCENT GLASS EDITION
// ═══════════════════════════════════════════════════════════════

import React, { useCallback, useMemo, useState, useEffect, useRef } from 'react'
import {
  Play, Gamepad2, Grid3X3, Clock,
  ChevronRight, Search, Mic, X
} from 'lucide-react'
import { useStore } from '../store/useStore'
import StatsPanel from '../components/StatsPanel'
import { openExternalUrl, resolveWebTarget } from '../ai/webSearch'
import HomeDashboardWidgets, { CustomizeWidgets } from './home/HomeDashboardWidgets'
import { useHomeDashboardPreferences } from './home/useHomeDashboardPreferences'

/* ─── DESIGN TOKENS ─────────────────────────────────────────── */
const T = {
  purple:      '#8B5CF6',
  blue:        '#60A5FA',
  blueDeep:    '#5b8cff',
  textPrimary: '#f2f5ff',
  textMuted:   '#9AA3B2',
  textDim:     '#68728a',
  border:      'rgba(255,255,255,0.08)',
  borderHover: 'rgba(139,92,246,0.32)',
  shadowLow:   '0 6px 28px rgba(0,0,0,0.34)',
}

const iconButton = {
  border: 0,
  color: '#9AA3B2',
  background: 'transparent',
  cursor: 'pointer',
  padding: 4,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
}

/* ─── GLOBAL STYLES ─────────────────────────────────────────── */
const GLOBAL_CSS = `
  .aos-root * { box-sizing: border-box; margin: 0; padding: 0; }
  .aos-root { font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Inter', sans-serif; }

  .aos-scroll::-webkit-scrollbar { width: 4px; }
  .aos-scroll::-webkit-scrollbar-track { background: transparent; }
  .aos-scroll::-webkit-scrollbar-thumb { background: rgba(139,92,246,0.22); border-radius: 2px; }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes pulseDot {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%      { opacity: 0.45; transform: scale(0.85); }
  }

  .aos-fade-up {
    opacity: 0;
    animation: fadeUp 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards;
  }

  .aos-status-dot {
    animation: pulseDot 2.8s ease-in-out infinite;
  }

  /* ── SPOTLIGHT SEARCH BAR ───────────────────────────── */
  .aos-spotlight {
    transition: border-color 0.22s ease, box-shadow 0.22s ease, background 0.22s ease;
  }
  .aos-spotlight:focus-within {
    background: rgba(15, 21, 44, 0.56) !important;
    border-color: rgba(139, 92, 246, 0.42) !important;
    box-shadow:
      0 14px 42px rgba(0, 0, 0, 0.45),
      0 0 0 1px rgba(139, 92, 246, 0.25),
      0 0 28px rgba(91, 140, 255, 0.14) !important;
  }

  .vault-pill-btn {
    transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .vault-pill-btn:hover {
    background: rgba(139, 92, 246, 0.22) !important;
    border-color: rgba(139, 92, 246, 0.45) !important;
    color: #ffffff !important;
    transform: translateY(-1px);
  }

  /* ── GAME CARTRIDGE TILE (BOTTOM SHELF) ─────────────── */
  .game-cartridge {
    transition:
      transform 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      box-shadow 0.24s cubic-bezier(0.22, 1, 0.36, 1),
      border-color 0.24s ease,
      background 0.24s ease;
  }
  .game-cartridge:hover {
    transform: translateY(-3px) scale(1.012);
    background: linear-gradient(145deg, rgba(255,255,255,0.075) 0%, rgba(16,22,46,0.46) 100%) !important;
    border-color: rgba(139, 92, 246, 0.34) !important;
    box-shadow:
      0 16px 38px rgba(0, 0, 0, 0.48),
      0 0 24px rgba(139, 92, 246, 0.12),
      inset 0 1px 0 rgba(255, 255, 255, 0.12) !important;
  }
  .game-cartridge .cartridge-play {
    opacity: 0.78;
    transform: translateX(0);
    transition: all 0.2s cubic-bezier(0.22, 1, 0.36, 1);
  }
  .game-cartridge:hover .cartridge-play {
    opacity: 1;
    background: linear-gradient(135deg, #5b8cff 0%, #8B5CF6 100%) !important;
    color: #fff !important;
    border-color: transparent !important;
    box-shadow: 0 4px 14px rgba(139, 92, 246, 0.38);
  }

  /* ── TIMELINE ROW ───────────────────────────────────── */
  .tl-row {
    transition: background 0.16s ease, transform 0.16s ease;
  }
  .tl-row:hover {
    background: rgba(255, 255, 255, 0.035) !important;
  }
  .tl-launch {
    opacity: 0;
    transition: opacity 0.16s ease, background 0.16s ease;
  }
  .tl-row:hover .tl-launch {
    opacity: 1;
  }
  .tl-launch:hover {
    background: rgba(91, 140, 255, 0.22) !important;
  }

  /* ── SECTION ACTIONS ────────────────────────────────── */
  .sec-action-btn {
    transition: opacity 0.16s, color 0.16s, transform 0.16s;
  }
  .sec-action-btn:hover {
    opacity: 1 !important;
    color: #f2f5ff !important;
    transform: translateX(2px);
  }

  /* ── WIDGET & STAT HOVER ────────────────────────────── */
  .aos-widget-card {
    transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.22s ease, box-shadow 0.22s ease;
  }
  .aos-widget-card:hover {
    border-color: rgba(139, 92, 246, 0.24) !important;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.09) !important;
  }
`

function useGlobalStyle(css) {
  useEffect(() => {
    const id = 'aos-global-style-v3'
    if (document.getElementById(id)) return
    const el = document.createElement('style')
    el.id = id
    el.textContent = css
    document.head.appendChild(el)
  }, [css])
}

/* ─── ROOT ───────────────────────────────────────────────────── */
export default function Home() {
  useGlobalStyle(GLOBAL_CSS)

  const games = useStore(state => state.games)
  const apps = useStore(state => state.apps)
  const recentLaunches = useStore(state => state.recentLaunches)
  const launchItem = useStore(state => state.launchItem)
  const setActivePage = useStore(state => state.setActivePage)
  const addNotification = useStore(state => state.addNotification)

  const { visibleWidgets, toggleWidget, restoreWidgets } = useHomeDashboardPreferences()
  const [query, setQuery] = useState('')
  const [selectedResult, setSelectedResult] = useState(0)
  const [now] = useState(() => Date.now())
  const searchInputRef = useRef(null)

  /* Global '/' or 'Cmd/Ctrl + K' shortcut to focus Spotlight search */
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = document.activeElement?.tagName
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA'
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
      } else if (e.key === '/' && !isTyping) {
        e.preventDefault()
        searchInputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    const localMatches = [
      ...apps.filter(item => item.name?.toLowerCase().includes(term)).map(item => ({ ...item, type: 'app' })),
      ...games.filter(item => item.name?.toLowerCase().includes(term)).map(item => ({ ...item, type: 'game' })),
    ].slice(0, 8)
    return [
      ...localMatches,
      { id: 'web-search', type: 'web', query: query.trim(), name: resolveWebTarget(query).kind === 'url'
        ? `Open ${resolveWebTarget(query).url} in browser`
        : `Search the web for '${query.trim()}'` },
    ]
  }, [apps, games, query])

  const featuredGames = useMemo(
    () => [...games].sort((a, b) => (b.launchCount || 0) - (a.launchCount || 0)).slice(0, 3),
    [games]
  )

  const recents = useMemo(() => recentLaunches.slice(0, 5), [recentLaunches])

  const todayItems = useMemo(
    () => recents.filter(i => now - (i.launchedAt || 0) < 86400000),
    [now, recents]
  )
  const yesterItems = useMemo(
    () => recents.filter(i => now - (i.launchedAt || 0) >= 86400000 && now - (i.launchedAt || 0) < 172800000),
    [now, recents]
  )

  const launchRecent = useCallback((item) => launchItem(item, item.type), [launchItem])

  const openSearchResult = async (item) => {
    if (!item) return
    if (item.type === 'web') {
      const { url } = resolveWebTarget(item.query)
      setQuery('')
      const result = await openExternalUrl(url, 'chrome')
      if (!result?.success) addNotification({ type: 'warning', message: result?.error || 'Could not open the browser.' })
      return
    }
    launchItem(item, item.type)
    setQuery('')
  }

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const formattedDate = new Date().toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <div
      className="aos-root"
      style={{
        height: '100%',
        background: 'transparent',
        color: T.textPrimary,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        className="aos-scroll"
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '32px 52px 56px',
          background: 'transparent',
        }}
      >
        {/* Subtle top ambient glow */}
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            height: 340,
            background: 'radial-gradient(ellipse 54% 40% at 45% 0%, rgba(91,140,255,0.065) 0%, transparent 72%)',
            pointerEvents: 'none',
            zIndex: 0,
          }}
        />

        <div style={{ maxWidth: 1520, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          {/* ── TOP UTILITY BAR (STATUS + CUSTOMIZE) ───────────── */}
          <div
            className="aos-fade-up"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 22,
              position: 'relative',
              zIndex: 50,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <span
                className="aos-status-dot"
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#34d399',
                  boxShadow: '0 0 10px rgba(52, 211, 153, 0.65)',
                }}
              />
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.14em',
                  textTransform: 'uppercase',
                  color: T.textMuted,
                }}
              >
                Arcade Kernel · Online
              </span>
            </div>

            <CustomizeWidgets
              visibleWidgets={visibleWidgets}
              onToggle={toggleWidget}
              onRestore={restoreWidgets}
            />
          </div>

          {/* ── HERO GREETING & UNIFIED SPOTLIGHT COMMAND BAR ── */}
          <header
            className="aos-fade-up"
            style={{
              animationDelay: '40ms',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              padding: '10px 0 34px',
            }}
          >
            <div
              style={{
                fontSize: 11,
                fontWeight: 500,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
                color: T.textMuted,
                marginBottom: 10,
              }}
            >
              {formattedDate}
            </div>

            <h1
              style={{
                margin: 0,
                fontSize: 36,
                fontWeight: 500,
                letterSpacing: '-0.04em',
                lineHeight: 1.15,
                background: 'linear-gradient(180deg, #ffffff 15%, #b8c4ea 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              {greeting}.
            </h1>

            <p
              style={{
                marginTop: 8,
                fontSize: 13,
                color: T.textMuted,
                letterSpacing: '-0.01em',
              }}
            >
              Workspace ready. Search modules, manage tasks, or talk to VAULT.
            </p>

            {/* Centered Spotlight Command Pill */}
            <div style={{ position: 'relative', width: '100%', maxWidth: 660, marginTop: 24 }}>
              <div
                className="aos-spotlight"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '8px 8px 8px 16px',
                  borderRadius: 14,
                  background: 'linear-gradient(145deg, rgba(255,255,255,0.06) 0%, rgba(11,16,34,0.38) 100%)',
                  border: '1px solid rgba(255,255,255,0.10)',
                  boxShadow: '0 10px 32px rgba(0,0,0,0.34), inset 0 1px 0 rgba(255,255,255,0.08)',
                }}
              >
                <Search size={15} color={T.textMuted} style={{ flexShrink: 0 }} />
                <input
                  ref={searchInputRef}
                  id="home-library-search"
                  value={query}
                  onChange={event => {
                    setQuery(event.target.value)
                    setSelectedResult(0)
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Escape') setQuery('')
                    if (event.key === 'ArrowDown' && results.length) {
                      event.preventDefault()
                      setSelectedResult(value => (value + 1) % results.length)
                    }
                    if (event.key === 'ArrowUp' && results.length) {
                      event.preventDefault()
                      setSelectedResult(value => (value - 1 + results.length) % results.length)
                    }
                    if (event.key === 'Enter' && results.length) openSearchResult(results[selectedResult])
                  }}
                  placeholder="Search apps, tools, or games…"
                  aria-label="Search apps and games"
                  style={{
                    flex: 1,
                    minWidth: 0,
                    background: 'transparent',
                    border: 0,
                    outline: 0,
                    color: T.textPrimary,
                    fontSize: 13,
                  }}
                />

                {query ? (
                  <button
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    style={{ ...iconButton, color: T.textMuted }}
                  >
                    <X size={14} />
                  </button>
                ) : (
                  <kbd
                    style={{
                      fontSize: 10,
                      fontWeight: 600,
                      color: T.textDim,
                      padding: '3px 7px',
                      borderRadius: 6,
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.07)',
                      fontFamily: 'inherit',
                    }}
                  >
                    ⌘K
                  </kbd>
                )}

                <div style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.08)', margin: '0 2px' }} />

                <button
                  type="button"
                  onClick={() => document.querySelector('.ambient-command-pill button[title="Push to talk"]')?.click()}
                  className="vault-pill-btn"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    color: '#e0e7ff',
                    background: 'rgba(139, 92, 246, 0.14)',
                    border: '1px solid rgba(139, 92, 246, 0.28)',
                    borderRadius: 10,
                    padding: '7px 12px',
                    cursor: 'pointer',
                    fontSize: 11,
                    fontWeight: 500,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Mic size={13} color="#a78bfa" />
                  Talk to VAULT
                </button>
              </div>

              {/* Search Dropdown Results */}
              {query.trim() && (
                <div
                  role="listbox"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: 'calc(100% + 8px)',
                    zIndex: 25,
                    overflow: 'hidden',
                    borderRadius: 12,
                    background: 'rgba(11, 15, 30, 0.96)',
                    border: '1px solid rgba(139, 92, 246, 0.25)',
                    boxShadow: '0 18px 44px rgba(0,0,0,0.58)',
                    backdropFilter: 'blur(24px)',
                    textAlign: 'left',
                  }}
                >
                  {results.length ? (
                    results.map((item, index) => (
                      <button
                        key={`${item.type}-${item.id}`}
                        role="option"
                        aria-selected={selectedResult === index}
                        onMouseEnter={() => setSelectedResult(index)}
                        onClick={() => openSearchResult(item)}
                        style={{
                          width: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          padding: '10px 14px',
                          border: 0,
                          borderBottom: '1px solid rgba(255,255,255,0.04)',
                          textAlign: 'left',
                          color: T.textPrimary,
                          background: selectedResult === index ? 'rgba(91,140,255,0.14)' : 'transparent',
                          cursor: 'pointer',
                          fontSize: 12,
                        }}
                      >
                        {item.type === 'web'
                          ? <Search size={14} color={T.blue} />
                          : item.type === 'game'
                            ? <Gamepad2 size={14} color={T.purple} />
                            : <Grid3X3 size={14} color={T.blue} />}
                        <span>{item.name}</span>
                        <span style={{ color: T.textDim, fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.06em', marginLeft: 'auto' }}>
                          {item.type === 'web' ? 'WEB' : item.type}
                        </span>
                      </button>
                    ))
                  ) : (
                    <div style={{ padding: 14, color: T.textMuted, fontSize: 12 }}>
                      No matching apps or games found.
                    </div>
                  )}
                </div>
              )}
            </div>
          </header>

          {/* Dotted architectural divider */}
          <div
            style={{
              height: 1,
              width: '100%',
              borderBottom: '1px dashed rgba(255, 255, 255, 0.09)',
              marginBottom: 32,
            }}
          />

          {/* ── MAIN WORKSPACE GRID (PRODUCTIVITY LEFT + ORIGINAL STATS RIGHT) ── */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 300px',
              gap: 32,
              alignItems: 'start',
            }}
          >
            {/* LEFT PRIMARY COLUMN */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 36, minWidth: 0 }}>
              {/* 1. PRODUCTIVITY WIDGETS */}
              <section className="aos-fade-up" style={{ animationDelay: '80ms' }}>
                <div style={{ marginBottom: 14 }}>
                  <SectionLabel title="Workspace Deck" icon={<Grid3X3 size={12} />} />
                </div>
                <HomeDashboardWidgets visibleWidgets={visibleWidgets} onRemove={toggleWidget} />
              </section>

              {/* 2. RECENT ACTIVITY */}
              {recents.length > 0 && (
                <Section
                  title="Recent Activity"
                  icon={<Clock size={12} />}
                  delay={140}
                >
                  <Timeline
                    todayItems={todayItems}
                    yesterItems={yesterItems}
                    now={now}
                    onLaunch={launchRecent}
                  />
                </Section>
              )}

              {/* Dotted divider separating productivity from bottom game shelf */}
              {featuredGames.length > 0 && (
                <div
                  style={{
                    height: 1,
                    width: '100%',
                    borderBottom: '1px dashed rgba(255, 255, 255, 0.08)',
                  }}
                />
              )}

              {/* 3. GAMES SHELF (STRICTLY AT BOTTOM, COMPACT CARTRIDGE STYLE) */}
              {featuredGames.length > 0 && (
                <Section
                  title="Quick Launch · Games"
                  icon={<Gamepad2 size={12} />}
                  action="All Games"
                  onAction={() => setActivePage('games')}
                  delay={180}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
                      gap: 14,
                    }}
                  >
                    {featuredGames.map((game, i) => (
                      <GameCartridge
                        key={game.id}
                        item={game}
                        rank={i + 1}
                        launchItem={launchItem}
                      />
                    ))}
                  </div>
                </Section>
              )}
            </div>

            {/* RIGHT SIDEBAR: ORIGINAL SYSTEM STATS PANEL */}
            <aside style={{ position: 'sticky', top: 0, width: 300 }}>
              <div className="aos-fade-up" style={{ animationDelay: '100ms', width: '100%' }}>
                <StatsPanel />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── SECTION ────────────────────────────────────────────────── */
function Section({ title, icon, action, onAction, delay = 0, children }) {
  return (
    <div className="aos-fade-up" style={{ animationDelay: `${delay}ms` }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 14,
        }}
      >
        <SectionLabel title={title} icon={icon} />
        {action && (
          <button
            className="sec-action-btn"
            onClick={onAction}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              color: T.blue,
              fontSize: 11,
              fontWeight: 500,
              opacity: 0.78,
            }}
          >
            {action} <ChevronRight size={12} />
          </button>
        )}
      </div>
      {children}
    </div>
  )
}

function SectionLabel({ title, icon }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div
        style={{
          width: 5,
          height: 5,
          borderRadius: '50%',
          background: T.purple,
          opacity: 0.85,
          boxShadow: '0 0 8px rgba(139,92,246,0.55)',
        }}
      />
      <span style={{ color: T.textMuted, lineHeight: 1, display: 'inline-flex' }}>{icon}</span>
      <span
        style={{
          fontSize: 10,
          fontWeight: 600,
          letterSpacing: '0.13em',
          color: T.textMuted,
          textTransform: 'uppercase',
        }}
      >
        {title}
      </span>
    </div>
  )
}

/* ─── COMPACT HORIZONTAL GAME CARTRIDGE (BOTTOM SHELF) ───────── */
const GameCartridge = React.memo(function GameCartridge({ item, rank, launchItem }) {
  const onLaunch = useCallback(() => launchItem(item, 'game'), [item, launchItem])

  return (
    <div
      className="game-cartridge"
      onClick={onLaunch}
      role="button"
      tabIndex={0}
      onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onLaunch() } }}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: 10,
        borderRadius: 13,
        cursor: 'pointer',
        background: 'linear-gradient(145deg, rgba(255,255,255,0.05) 0%, rgba(11,16,34,0.34) 100%)',
        border: '1px solid rgba(255,255,255,0.075)',
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.06), ${T.shadowLow}`,
      }}
    >
      {/* Compact Square Thumbnail */}
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: 9,
          flexShrink: 0,
          position: 'relative',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, rgba(139,92,246,0.22) 0%, rgba(91,140,255,0.14) 100%)',
          border: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {item.image ? (
          <img
            src={item.image}
            alt={item.name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              objectPosition: 'center 15%',
            }}
          />
        ) : (
          <Gamepad2 size={20} color="rgba(255,255,255,0.4)" strokeWidth={1.5} />
        )}
      </div>

      {/* Title & Sessions */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 600,
            color: T.textPrimary,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {item.name}
        </div>
        <div
          style={{
            fontSize: 10,
            color: T.textMuted,
            marginTop: 3,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span style={{ color: '#a78bfa', fontWeight: 600 }}>0{rank}</span>
          <span>·</span>
          <span>{item.launchCount || 0} plays</span>
        </div>
      </div>

      {/* Tactile Play Pill */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onLaunch()
        }}
        aria-label={`Play ${item.name}`}
        className="cartridge-play"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 5,
          padding: '6px 11px',
          borderRadius: 8,
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.09)',
          color: T.textPrimary,
          fontSize: 11,
          fontWeight: 500,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        <Play size={10} fill="currentColor" />
        Play
      </button>
    </div>
  )
})

/* ─── TIMELINE ───────────────────────────────────────────────── */
const Timeline = React.memo(function Timeline({ todayItems, yesterItems, now, onLaunch }) {
  return (
    <div
      style={{
        padding: '12px 14px',
        borderRadius: 14,
        background: 'linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(11,16,34,0.26) 100%)',
        border: '1px solid rgba(255,255,255,0.07)',
      }}
    >
      {todayItems.length > 0 && (
        <>
          <GroupLabel text="Today" />
          {todayItems.map((item, i) => (
            <TimelineRow
              key={`${item.id}-${item.launchedAt}`}
              item={item}
              now={now}
              onLaunch={() => onLaunch(item)}
              isLast={i === todayItems.length - 1 && yesterItems.length === 0}
            />
          ))}
        </>
      )}
      {yesterItems.length > 0 && (
        <>
          <GroupLabel text="Yesterday" />
          {yesterItems.map((item, i) => (
            <TimelineRow
              key={`${item.id}-${item.launchedAt}`}
              item={item}
              now={now}
              onLaunch={() => onLaunch(item)}
              isLast={i === yesterItems.length - 1}
              faded
            />
          ))}
        </>
      )}
    </div>
  )
})

function GroupLabel({ text }) {
  return (
    <div
      style={{
        fontSize: 9,
        fontWeight: 600,
        letterSpacing: '0.12em',
        textTransform: 'uppercase',
        color: 'rgba(154,163,178,0.48)',
        padding: '4px 0 8px 22px',
        marginTop: 2,
      }}
    >
      {text}
    </div>
  )
}

const TimelineRow = React.memo(function TimelineRow({ item, now, onLaunch, isLast, faded }) {
  const handleLaunch = useCallback(() => onLaunch(item), [item, onLaunch])
  const ago = item.launchedAt ? Math.round((now - item.launchedAt) / 60000) : null
  const agoStr =
    ago === null
      ? ''
      : ago < 60
      ? `${ago}m ago`
      : ago < 1440
      ? `${Math.round(ago / 60)}h ago`
      : 'Yesterday'

  return (
    <div
      className="tl-row"
      onClick={handleLaunch}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '7px 10px 7px 2px',
        borderRadius: 9,
        cursor: 'pointer',
        background: 'transparent',
      }}
    >
      {/* Timeline dot + connector */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: 20,
          flexShrink: 0,
          alignSelf: 'stretch',
          paddingTop: 6,
        }}
      >
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: T.purple,
            opacity: faded ? 0.3 : 0.78,
            flexShrink: 0,
            boxShadow: faded ? 'none' : '0 0 8px rgba(139,92,246,0.5)',
          }}
        />
        {!isLast && (
          <div
            style={{
              flex: 1,
              width: 1,
              background: 'rgba(139,92,246,0.12)',
              marginTop: 4,
            }}
          />
        )}
      </div>

      {/* Item icon */}
      <div
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          flexShrink: 0,
          background: 'rgba(255,255,255,0.04)',
          border: '1px solid rgba(255,255,255,0.07)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: faded ? 0.5 : 1,
        }}
      >
        {item.type === 'game'
          ? <Gamepad2 size={13} color={T.purple} />
          : <Grid3X3 size={13} color={T.blue} />}
      </div>

      <div style={{ fontSize: 12, color: faded ? T.textMuted : T.textPrimary, whiteSpace: 'nowrap' }}>
        {item.name}
      </div>

      {/* Dotted telemetry leader line */}
      <div
        style={{
          flex: 1,
          height: 1,
          borderBottom: '1px dotted rgba(255,255,255,0.14)',
          margin: '0 8px',
        }}
      />

      <div style={{ fontSize: 10, color: T.textMuted, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>
        {agoStr}
      </div>

      <button
        className="tl-launch"
        onClick={(e) => {
          e.stopPropagation()
          handleLaunch()
        }}
        style={{
          fontSize: 10,
          padding: '4px 10px',
          borderRadius: 6,
          whiteSpace: 'nowrap',
          background: 'rgba(91,140,255,0.12)',
          border: '1px solid rgba(91,140,255,0.24)',
          color: T.blue,
          cursor: 'pointer',
          flexShrink: 0,
        }}
      >
        Launch
      </button>
    </div>
  )
})

/* ─── GLASS PANEL ────────────────────────────────────────────── */
export function GlassPanel({ delay = 0, className = '', style = {}, children }) {
  return (
    <div
      className={`aos-fade-up ${className}`}
      style={{
        animationDelay: `${delay}ms`,
        borderRadius: 14,
        padding: 14,
        position: 'relative',
        background: `
          linear-gradient(
            145deg,
            rgba(255,255,255,0.055) 0%,
            rgba(255,255,255,0.010) 100%
          ),
          rgba(11,16,34,0.32)
        `,
        backdropFilter: 'blur(28px) saturate(158%) brightness(1.07)',
        WebkitBackdropFilter: 'blur(28px) saturate(158%) brightness(1.07)',
        border: '1px solid rgba(255,255,255,0.08)',
        boxShadow: `
          inset 0 1px 0 rgba(255,255,255,0.07),
          0 12px 48px rgba(0,0,0,0.52)
        `,
        ...style,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '1px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.16) 30%, rgba(255,255,255,0.24) 50%, rgba(255,255,255,0.16) 70%, transparent 100%)',
          borderRadius: '14px 14px 0 0',
          pointerEvents: 'none',
        }}
      />
      {children}
    </div>
  )
}
