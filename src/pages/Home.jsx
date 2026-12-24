// ═══════════════════════════════════════════════════════════════
// ARCADE OS — Home Dashboard v3.0
// KINETIC WORKSTATION // TRUE TRANSLUCENT GLASS EDITION
// ═══════════════════════════════════════════════════════════════

import React, { useCallback, useMemo, useState, useEffect } from 'react'
import {
  Play, Gamepad2, Grid3X3, Clock,
  ChevronRight, X, Link2, Globe2, AppWindow,
  Plus, Trash2, FolderOpen, ExternalLink
} from 'lucide-react'
import { useStore } from '../store/useStore'
import StatsPanel from '../components/StatsPanel'
import { getDirectWebUrl, openExternalUrl } from '../ai/webSearch'
import SpotlightSearch from '../components/SpotlightSearch'
import HomeDashboardWidgets, { CustomizeWidgets } from './home/HomeDashboardWidgets'
import { useHomeDashboardPreferences } from './home/useHomeDashboardPreferences'

/* ─── DESIGN TOKENS ─────────────────────────────────────────── */
const T = {
  purple:      '#8B5CF6',
  blue:        '#60A5FA',
  blueDeep:    '#5b8cff',
  textPrimary: '#f2f5ff',
  textMuted:   '#B1BAC9',
  textDim:     '#929DB0',
  border:      'rgba(255,255,255,0.08)',
  borderHover: 'rgba(139,92,246,0.32)',
  shadowLow:   '0 6px 28px rgba(0,0,0,0.34)',
}

/* ─── GLOBAL STYLES ─────────────────────────────────────────── */
const GLOBAL_CSS = `
  .aos-root *, .aos-root *::before, .aos-root *::after { box-sizing: border-box; }
  /* :where() = zero specificity, so component classes (e.g. .aos-spotlight) can set their own padding */
  :where(.aos-root) * { margin: 0; padding: 0; }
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
    border-color: rgba(190, 199, 255, 0.28) !important;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.13), 0 12px 30px rgba(0,0,0,0.20) !important;
  }
`

function useGlobalStyle(css) {
  useEffect(() => {
    const id = 'aos-global-style-v4'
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
  const greetingName = useStore(state => state.settings.greetingName?.trim() || '')
  const savedQuickLinks = useStore(state => state.settings.quickLinks)
  const updateSettings = useStore(state => state.updateSettings)
  const launchItem = useStore(state => state.launchItem)
  const setActivePage = useStore(state => state.setActivePage)
  const addNotification = useStore(state => state.addNotification)

  const { visibleWidgets, toggleWidget, restoreWidgets } = useHomeDashboardPreferences()
  const [now] = useState(() => Date.now())
  const quickLinks = Array.isArray(savedQuickLinks) ? savedQuickLinks : []
  const saveQuickLinks = nextLinks => updateSettings({ quickLinks: nextLinks })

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
              position: 'relative',
              zIndex: 40,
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
              {greeting}{greetingName ? `, ${greetingName}` : ''}.
            </h1>

            <p
              style={{
                marginTop: 8,
                fontSize: 13,
                color: T.textMuted,
                letterSpacing: '-0.01em',
              }}
            >
             Play. Work. Launch. Command. One kernel for everything.
            </p>

            {/* Centered Spotlight Command Pill */}
            <div style={{ width: '100%', maxWidth: 760, marginTop: 24 }}>
              <SpotlightSearch quickLinks={quickLinks} />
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

              <QuickLinksSection
                links={quickLinks}
                onChange={saveQuickLinks}
                addNotification={addNotification}
              />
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
function QuickLinksSection({ links, onChange, addNotification }) {
  const [formOpen, setFormOpen] = useState(false)
  const [type, setType] = useState('app')
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')

  const closeForm = () => {
    setFormOpen(false)
    setName('')
    setTarget('')
  }

  const chooseApp = async () => {
    try {
      const selectedPath = await window.arcadeOS?.fs?.selectExecutable?.()
      if (!selectedPath) return
      setTarget(selectedPath)
      if (!name.trim()) {
        const fileName = selectedPath.split(/[\\/]/).pop() || ''
        setName(fileName.replace(/\.[^.]+$/, ''))
      }
    } catch (error) {
      addNotification({ type: 'error', message: error.message || 'Could not choose that application.' })
    }
  }

  const addLink = event => {
    event.preventDefault()
    const cleanName = name.trim()
    const cleanTarget = type === 'url' ? getDirectWebUrl(target) : target.trim()
    if (!cleanName || !cleanTarget) {
      addNotification({ type: 'warning', message: type === 'url' ? 'Enter a valid website URL.' : 'Enter an app name and choose its executable.' })
      return
    }
    if (links.some(link => link.type === type && link.target.toLowerCase() === cleanTarget.toLowerCase())) {
      addNotification({ type: 'info', message: 'That quick link is already saved.' })
      return
    }
    onChange([...links, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, type, name: cleanName, target: cleanTarget }])
    closeForm()
    addNotification({ type: 'success', message: `${cleanName} added to Quick Links.` })
  }

  const launchLink = async link => {
    try {
      const result = link.type === 'url'
        ? await openExternalUrl(link.target, 'chrome')
        : window.arcadeOS?.launch?.open
          ? await window.arcadeOS.launch.open(link.target)
          : { success: false, error: 'App launching is only available in the desktop app.' }
      addNotification({
        type: result?.success ? 'success' : 'error',
        message: result?.success ? `Opened ${link.name}.` : result?.error || `Could not open ${link.name}.`,
      })
    } catch (error) {
      addNotification({ type: 'error', message: error.message || `Could not open ${link.name}.` })
    }
  }

  return (
    <Section title="Quick Links" icon={<Link2 size={12} />} action={formOpen ? 'Close' : 'Add link'} onAction={() => formOpen ? closeForm() : setFormOpen(true)} delay={210}>
      {formOpen && (
        <form onSubmit={addLink} style={{ display: 'grid', gap: 12, padding: 16, marginBottom: 14, borderRadius: 14, background: 'linear-gradient(145deg, rgba(255,255,255,0.075), rgba(11,16,34,0.56))', border: '1px solid rgba(210,220,255,0.12)' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            {[
              { value: 'app', label: 'Application', Icon: AppWindow },
              { value: 'url', label: 'Website', Icon: Globe2 },
            ].map(option => (
              <button key={option.value} type="button" onClick={() => setType(option.value)} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 11px', borderRadius: 9, border: `1px solid ${type === option.value ? 'rgba(139,92,246,0.42)' : 'rgba(255,255,255,0.08)'}`, background: type === option.value ? 'rgba(139,92,246,0.16)' : 'rgba(255,255,255,0.025)', color: T.textPrimary, fontSize: 11, cursor: 'pointer' }}>
                <option.Icon size={13} />{option.label}
              </button>
            ))}
          </div>
          <input autoFocus value={name} onChange={event => setName(event.target.value)} placeholder="Link name" aria-label="Quick link name" maxLength={48} style={quickLinkInputStyle} />
          <div style={{ display: 'flex', gap: 8, minWidth: 0 }}>
            <input value={target} onChange={event => setTarget(event.target.value)} placeholder={type === 'url' ? 'https://example.com' : 'Path to application'} aria-label={type === 'url' ? 'Website URL' : 'Application path'} style={{ ...quickLinkInputStyle, flex: 1, minWidth: 0 }} />
            {type === 'app' && <button type="button" onClick={chooseApp} title="Browse for an application" style={quickLinkSecondaryButtonStyle}><FolderOpen size={14} /> Browse</button>}
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" onClick={closeForm} style={quickLinkSecondaryButtonStyle}>Cancel</button>
            <button type="submit" style={quickLinkPrimaryButtonStyle}><Plus size={13} /> Save link</button>
          </div>
        </form>
      )}

      {links.length ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12 }}>
          {links.map(link => {
            const Icon = link.type === 'url' ? Globe2 : AppWindow
            let detail = link.target
            if (link.type === 'url') {
              try { detail = new URL(link.target).hostname } catch {}
            }
            return (
              <div key={link.id} className="aos-widget-card" style={{ minWidth: 0, display: 'grid', gridTemplateColumns: '38px minmax(0, 1fr) auto', alignItems: 'center', gap: 10, padding: 12, borderRadius: 13, background: 'linear-gradient(145deg, rgba(255,255,255,0.075), rgba(11,16,34,0.56))', border: '1px solid rgba(210,220,255,0.12)' }}>
                <div style={{ width: 38, height: 38, display: 'grid', placeItems: 'center', borderRadius: 11, color: link.type === 'url' ? T.blue : T.purple, background: link.type === 'url' ? 'rgba(91,140,255,0.12)' : 'rgba(139,92,246,0.14)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <Icon size={17} />
                </div>
                <div style={{ minWidth: 0 }}>
                  <div title={link.name} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12, fontWeight: 600, color: T.textPrimary }}>{link.name}</div>
                  <div title={link.target} style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginTop: 4, fontSize: 10, color: T.textDim }}>{detail}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <button type="button" onClick={() => launchLink(link)} title={`Open ${link.name}`} aria-label={`Open ${link.name}`} style={quickLinkIconButtonStyle}><ExternalLink size={14} /></button>
                  <button type="button" onClick={() => onChange(links.filter(item => item.id !== link.id))} title={`Remove ${link.name}`} aria-label={`Remove ${link.name}`} style={{ ...quickLinkIconButtonStyle, color: '#fca5a5' }}><Trash2 size={14} /></button>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div style={{ padding: '20px 16px', borderRadius: 14, border: '1px dashed rgba(255,255,255,0.11)', color: T.textMuted, fontSize: 12, textAlign: 'center' }}>
          Add your favorite apps and websites for one-click access.
        </div>
      )}
    </Section>
  )
}

const quickLinkInputStyle = {
  width: '100%', minHeight: 38, padding: '9px 11px', borderRadius: 9,
  border: '1px solid rgba(255,255,255,0.09)', outline: 'none',
  background: 'rgba(255,255,255,0.035)', color: T.textPrimary, fontSize: 12,
}

const quickLinkSecondaryButtonStyle = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
  padding: '8px 10px', borderRadius: 9, border: '1px solid rgba(255,255,255,0.09)',
  background: 'rgba(255,255,255,0.04)', color: T.textMuted, fontSize: 11,
  cursor: 'pointer', whiteSpace: 'nowrap',
}

const quickLinkPrimaryButtonStyle = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6,
  padding: '8px 11px', borderRadius: 9, border: '1px solid rgba(139,92,246,0.35)',
  background: 'rgba(139,92,246,0.17)', color: T.textPrimary, fontSize: 11, cursor: 'pointer',
}

const quickLinkIconButtonStyle = {
  width: 28, height: 28, display: 'grid', placeItems: 'center', borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.035)',
  color: T.textMuted, cursor: 'pointer',
}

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
        background: 'linear-gradient(145deg, rgba(255,255,255,0.075) 0%, rgba(11,16,34,0.58) 100%)',
        border: '1px solid rgba(210,220,255,0.12)',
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
        background: 'linear-gradient(145deg, rgba(255,255,255,0.065) 0%, rgba(11,16,34,0.54) 100%)',
        border: '1px solid rgba(210,220,255,0.11)',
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
        backdropFilter: 'blur(calc(28px * var(--glass-strength, 1))) saturate(158%) brightness(1.07)',
        WebkitBackdropFilter: 'blur(calc(28px * var(--glass-strength, 1))) saturate(158%) brightness(1.07)',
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
