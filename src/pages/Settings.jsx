import React, { useEffect, useState, useRef } from "react";
import { createPortal } from 'react-dom'
import { Database, AlertTriangle, Palette, Rocket, Library, Volume2, ChevronDown, Check } from "lucide-react";
import { useStore } from "../store/useStore";

const isElectron = typeof window !== 'undefined' && Boolean(window.arcadeOS)

export default function ControlPanel() {
  const games = useStore(state => state.games) || [];
  const apps = useStore(state => state.apps) || [];
  const clearLibrary = useStore(state => state.clearLibrary) || (() => {});
  const greetingName = useStore(state => state.settings.greetingName) || '';
  const updateSettings = useStore(state => state.updateSettings);
  const settings = useStore(state => state.settings)

  const [progress, setProgress] = useState(0);
  const intervalRef = useRef(null);
  const [startupEnabled, setStartupEnabled] = useState(false)
  const [startupStatus, setStartupStatus] = useState(isElectron ? 'Loading startup status…' : 'Available in the desktop app.')

  useEffect(() => {
    if (!isElectron) return
    let active = true
    window.arcadeOS.ai.getStartup()
      .then(result => {
        if (!active) return
        const enabled = Boolean(result?.openAtLogin)
        setStartupEnabled(enabled)
        setStartupStatus(enabled ? 'Arcade OS starts automatically when you sign in.' : 'Arcade OS does not start automatically.')
      })
      .catch(() => { if (active) setStartupStatus('Could not read Windows startup settings.') })
    return () => { active = false }
  }, [])

  const changeStartup = async enabled => {
    if (!isElectron) return
    setStartupStatus('Updating startup…')
    try {
      const result = await window.arcadeOS.ai.setStartup(enabled)
      setStartupEnabled(Boolean(result?.openAtLogin ?? enabled))
      setStartupStatus(enabled ? 'Arcade OS will start when you sign in.' : 'Arcade OS will not start automatically.')
    } catch {
      setStartupStatus('Could not update Windows startup settings.')
    }
  }

  const startHold = () => {
    let value = 0;

    intervalRef.current = setInterval(() => {
      value += 4;
      setProgress(value);

      if (value >= 100) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        clearLibrary();
        setProgress(0);
      }
    }, 40);
  };

  const cancelHold = () => {
    clearInterval(intervalRef.current);
    intervalRef.current = null;
    setProgress(0);
  };

  useEffect(() => () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
  }, []);

  return (
    <div style={styles.page}>
      {/* ambient glow */}
      <div style={styles.ambientA} />
      <div style={styles.ambientB} />

      <div style={styles.container}>
        {/* HEADER */}
        <div style={styles.header}>
          <div style={styles.headerIcon}>
            <Database size={18} />
          </div>

          <div>
            <div style={styles.eyebrow}>SYSTEM MANAGEMENT</div>
            <h1 style={styles.title}>CONTROL PANEL</h1>
          </div>
        </div>

        <div style={styles.card}>
          <div style={styles.sectionTitle}>PERSONALIZATION</div>
          <label htmlFor="greeting-name" style={{ display: "block", fontSize: 13, color: "#e5e7eb", marginBottom: 8 }}>
            Greeting name
          </label>
          <input
            id="greeting-name"
            type="text"
            value={greetingName}
            maxLength={32}
            placeholder="e.g. Name"
            onChange={event => updateSettings({ greetingName: event.target.value })}
            style={styles.greetingInput}
          />
          <div style={{ fontSize: 11, color: "#9AA3B2", marginTop: 8 }}>
            Shown in your Home greeting, for example: Good afternoon, Krish.
          </div>
        </div>

        <div style={styles.card}>
          <SectionHeading icon={Palette} title="Appearance" />
          <RangeSetting
            label="Wallpaper dimming"
            description="Darken the desktop backdrop behind Arcade OS."
            value={settings.wallpaperDim ?? 0}
            min={0} max={100} step={5} suffix="%"
            onChange={value => updateSettings({ wallpaperDim: value })}
          />
          <RangeSetting
            label="Glass strength"
            description="Adjust the blur on the app’s glass surfaces."
            value={settings.glassStrength ?? 50}
            min={0} max={100} step={5}
            displayValue={value => value < 30 ? 'Light' : value > 70 ? 'Strong' : 'Balanced'}
            onChange={value => updateSettings({ glassStrength: value })}
          />
        </div>

        <div style={styles.card}>
          <SectionHeading icon={Rocket} title="Startup behavior" />
          <ToggleSetting
            label="Start with Windows"
            description={startupStatus}
            checked={startupEnabled}
            disabled={!isElectron || startupStatus === 'Loading startup status…' || startupStatus === 'Updating startup…'}
            onChange={changeStartup}
          />
          <SelectSetting
            label="Launch page"
            description="Choose which page opens when Arcade OS starts."
            value={settings.launchPage || 'last'}
            options={[
              ['last', 'Last used page'], ['home', 'Home'], ['games', 'Games'],
              ['apps', 'Apps'], ['files', 'File Explorer'],
            ]}
            onChange={value => updateSettings({ launchPage: value })}
          />
        </div>

        <div style={styles.card}>
          <SectionHeading icon={Library} title="Library behavior" />
          <SelectSetting
            label="Apps default view"
            description="Choose the starting layout for your apps library."
            value={settings.appsDefaultView || localStorage.getItem('apps_view') || 'grid'}
            options={[['grid', 'Grid'], ['list', 'List']]}
            onChange={value => {
              updateSettings({ appsDefaultView: value })
            }}
          />
          <SelectSetting
            label="Games default view"
            description="Choose the starting layout for your games library."
            value={settings.gamesDefaultView || localStorage.getItem('gameView') || 'grid'}
            options={[['grid', 'Grid'], ['list', 'List']]}
            onChange={value => {
              updateSettings({ gamesDefaultView: value })
            }}
          />
          <ToggleSetting
            label="Show hidden files"
            description="Include dotfiles and normally hidden system entries in File Explorer."
            checked={Boolean(settings.showHiddenFiles)}
            onChange={checked => updateSettings({ showHiddenFiles: checked })}
          />
        </div>

        <div style={styles.card}>
          <SectionHeading icon={Volume2} title="Interface sounds" />
          <ToggleSetting
            label="Sound effects"
            description="Play subtle sounds when hovering over apps and games."
            checked={settings.uiSoundsEnabled !== false}
            onChange={checked => updateSettings({ uiSoundsEnabled: checked })}
          />
          <RangeSetting
            label="Sound volume"
            description="Set the level of interface hover sounds."
            value={settings.uiSoundVolume ?? 35}
            min={0} max={100} step={5} suffix="%"
            disabled={settings.uiSoundsEnabled === false}
            onChange={value => updateSettings({ uiSoundVolume: value })}
          />
        </div>

        {/* STATS */}
        <div style={styles.card}>
          <div style={styles.sectionTitle}>LIBRARY STATUS</div>

          <div style={styles.stats}>
            <Stat label="Games" value={games.length} />
            <Stat label="Apps" value={apps.length} />
            <Stat label="Total" value={games.length + apps.length} />
          </div>
        </div>

        {/* RESET */}
        <div style={{ ...styles.card, ...styles.dangerCard }}>
          <div style={styles.sectionTitle}>SYSTEM RESET</div>

          <div style={styles.resetRow}>
            <div style={styles.dangerText}>
              Hold to permanently clear your library
            </div>

            <div
              style={styles.holdWrapper}
              onMouseDown={startHold}
              onMouseUp={cancelHold}
              onMouseLeave={cancelHold}
            >
              <div
                style={{
                  ...styles.progressRing,
                  background: `conic-gradient(rgba(239,68,68,0.95) ${progress}%, transparent ${progress}%)`,
                }}
              />

              <button style={styles.resetBtn}>
                <AlertTriangle size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- COMPONENTS ---------- */

function SectionHeading({ icon: Icon, title }) {
  return (
    <div style={{ ...styles.sectionTitle, display: 'flex', alignItems: 'center', gap: 9, marginBottom: 10 }}>
      <Icon size={15} color="#aab8d4" />
      {title}
    </div>
  )
}

function RangeSetting({ label, description, value, min, max, step, suffix = '', displayValue, onChange, disabled = false }) {
  const shown = displayValue ? displayValue(value) : `${value}${suffix}`
  return (
    <div style={styles.settingRow}>
      <div style={styles.settingCopy}>
        <div style={styles.settingLabel}>{label}<span style={styles.settingValue}>{shown}</span></div>
        <div style={styles.settingDescription}>{description}</div>
        <input
          aria-label={label}
          type="range"
          min={min} max={max} step={step} value={value}
          disabled={disabled}
          onChange={event => onChange(Number(event.target.value))}
          style={{ ...styles.range, opacity: disabled ? 0.45 : 1 }}
        />
      </div>
    </div>
  )
}

function SelectSetting({ label, description, value, options, onChange }) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState({ top: 0, left: 0, width: 190 })
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const selectedLabel = options.find(([optionValue]) => optionValue === value)?.[1] || value

  useEffect(() => {
    if (!open) return undefined
    const closeOutside = event => {
      if (!triggerRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnScroll = () => setOpen(false)
    document.addEventListener('mousedown', closeOutside)
    window.addEventListener('scroll', closeOnScroll, true)
    return () => {
      document.removeEventListener('mousedown', closeOutside)
      window.removeEventListener('scroll', closeOnScroll, true)
    }
  }, [open])

  const toggleMenu = () => {
    if (open) {
      setOpen(false)
      return
    }
    const rect = triggerRef.current?.getBoundingClientRect()
    if (rect) {
      const width = Math.max(190, rect.width)
      setPosition({
        top: Math.min(rect.bottom + 7, window.innerHeight - 12 - options.length * 38 - 12),
        left: Math.min(rect.right - width, window.innerWidth - width - 12),
        width,
      })
    }
    setOpen(true)
  }

  return (
    <div style={styles.settingRow}>
      <div style={styles.settingCopy}>
        <div style={styles.settingLabel}>{label}</div>
        <div style={styles.settingDescription}>{description}</div>
      </div>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={toggleMenu}
        onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}
        style={{ ...styles.settingSelect, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, cursor: 'pointer' }}
      >
        <span>{selectedLabel}</span>
        <ChevronDown size={14} color="#AEBBD0" style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.18s ease' }} />
      </button>
      {open && createPortal(
        <div
          ref={menuRef}
          role="listbox"
          aria-label={label}
          style={{ ...styles.settingMenu, top: position.top, left: position.left, width: position.width }}
        >
          {options.map(([optionValue, optionLabel]) => {
            const selected = optionValue === value
            return (
              <button
                key={optionValue}
                type="button"
                role="option"
                aria-selected={selected}
                onClick={() => { onChange(optionValue); setOpen(false) }}
                onMouseEnter={event => { if (!selected) event.currentTarget.style.background = 'rgba(139,92,246,0.13)' }}
                onMouseLeave={event => { if (!selected) event.currentTarget.style.background = 'transparent' }}
                style={{ ...styles.settingOption, background: selected ? 'rgba(139,92,246,0.18)' : 'transparent', color: selected ? '#F0ECFA' : '#C2CCDA' }}
              >
                <span>{optionLabel}</span>
                {selected && <Check size={14} color="#C4B5FD" />}
              </button>
            )
          })}
        </div>,
        document.body
      )}
    </div>
  )
}

function ToggleSetting({ label, description, checked, onChange, disabled = false }) {
  return (
    <div style={styles.settingRow}>
      <div style={styles.settingCopy}>
        <div style={styles.settingLabel}>{label}</div>
        <div style={styles.settingDescription}>{description}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        style={{ ...styles.switch, background: checked ? 'linear-gradient(135deg,#6b8dff,#8b5cf6)' : 'rgba(148,163,184,0.24)', opacity: disabled ? 0.5 : 1 }}
      >
        <span style={{ ...styles.switchKnob, transform: checked ? 'translateX(18px)' : 'translateX(0)' }} />
      </button>
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div style={styles.statBox}>
      <div style={styles.statGlow} />

      <div style={styles.statValue}>{value}</div>
      <div style={styles.statLabel}>{label}</div>
    </div>
  );
}

/* ---------- STYLES ---------- */

const styles = {
  page: {
    position: "relative",
    height: "100%",
    overflowY: "auto",
    overflowX: "hidden",
    overscrollBehavior: "contain",

    /* REMOVED solid opaque background */
    background: "transparent",

    color: "#e5e7eb",
    backdropFilter: "blur(calc(12px * var(--glass-strength, 1))) saturate(135%)",
    WebkitBackdropFilter: "blur(calc(12px * var(--glass-strength, 1))) saturate(135%)",
  },

  /* ambient glows */
  ambientA: {
    position: "absolute",
    top: -120,
    left: -120,
    width: 340,
    height: 340,
    borderRadius: "50%",
    background: "rgba(91,140,255,0.14)",
    filter: "blur(58px)",
    pointerEvents: "none",
  },

  ambientB: {
    position: "absolute",
    right: -100,
    bottom: -100,
    width: 300,
    height: 300,
    borderRadius: "50%",
    background: "rgba(139,92,246,0.12)",
    filter: "blur(58px)",
    pointerEvents: "none",
  },

  container: {
    position: "relative",
    zIndex: 2,
    maxWidth: 760,
    margin: "auto",
    padding: "56px 26px 100px",
  },

  header: {
    display: "flex",
    alignItems: "center",
    gap: 14,
    marginBottom: 46,
  },

  headerIcon: {
    width: 46,
    height: 46,
    borderRadius: 14,

    background: `
      linear-gradient(
        145deg,
        rgba(255,255,255,0.08),
        rgba(255,255,255,0.02)
      ),
      rgba(7,9,22,0.32)
    `,

    border: "1px solid rgba(255,255,255,0.08)",

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    backdropFilter: "blur(calc(18px * var(--glass-strength, 1)))",
    WebkitBackdropFilter: "blur(calc(18px * var(--glass-strength, 1)))",

    boxShadow:
      "0 10px 40px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.06)",
  },

  eyebrow: {
    fontSize: 10,
    letterSpacing: "0.22em",
    color: "#7c86b2",
    marginBottom: 4,
  },

  title: {
    fontSize: 24,
    letterSpacing: "0.18em",
    fontWeight: "700",
    color: "#f3f6ff",
  },

  card: {
    position: "relative",
    overflow: "hidden",

    marginBottom: 30,
    padding: 26,
    borderRadius: 24,

    background: `
      linear-gradient(
        145deg,
        rgba(255,255,255,0.06) 0%,
        rgba(255,255,255,0.015) 100%
      ),
      rgba(7,9,22,0.28)
    `,

    border: "1px solid rgba(255,255,255,0.08)",

    backdropFilter: "blur(calc(18px * var(--glass-strength, 1))) saturate(150%)",
    WebkitBackdropFilter: "blur(calc(18px * var(--glass-strength, 1))) saturate(150%)",

    boxShadow:
      "0 18px 60px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.06)",
  },

  sectionTitle: {
    fontSize: 11,
    letterSpacing: "0.18em",
    color: "#7b85ad",
    marginBottom: 22,
  },

  settingRow: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 18,
    padding: '13px 0',
    borderBottom: '1px solid rgba(255,255,255,0.055)',
  },
  settingCopy: { flex: 1, minWidth: 0 },
  settingLabel: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    color: '#e7ebf5',
    fontSize: 13,
    fontWeight: 500,
  },
  settingValue: { color: '#c4b5fd', fontSize: 12, fontWeight: 500 },
  settingDescription: { color: '#aab5c8', fontSize: 11, lineHeight: 1.5, marginTop: 3 },
  range: {
    display: 'block',
    width: '100%',
    maxWidth: 420,
    marginTop: 10,
    accentColor: '#8b7cf6',
    cursor: 'pointer',
  },
  settingSelect: {
    minWidth: 150,
    padding: '7px 10px',
    borderRadius: 9,
    border: '1px solid rgba(255,255,255,0.13)',
    background: 'linear-gradient(145deg, rgba(255,255,255,0.07), rgba(11,16,34,0.62))',
    color: '#edf1fb',
    outline: 'none',
    fontSize: 12,
    fontFamily: 'inherit',
  },
  settingMenu: {
    position: 'fixed',
    zIndex: 10000,
    padding: 6,
    borderRadius: 12,
    border: '1px solid rgba(139,92,246,0.24)',
    background: 'rgba(11,15,30,0.97)',
    backdropFilter: 'blur(calc(24px * var(--glass-strength, 1))) saturate(150%)',
    WebkitBackdropFilter: 'blur(calc(24px * var(--glass-strength, 1))) saturate(150%)',
    boxShadow: '0 18px 46px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.07)',
    maxHeight: 'min(280px, calc(100vh - 24px))',
    overflowY: 'auto',
    animation: 'menuPop 0.16s cubic-bezier(0.16,1,0.3,1)',
  },
  settingOption: {
    width: '100%',
    minHeight: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: '8px 10px',
    border: '1px solid transparent',
    borderRadius: 8,
    fontFamily: 'inherit',
    fontSize: 12,
    fontWeight: 450,
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'background 0.14s ease, color 0.14s ease',
  },
  switch: {
    width: 40,
    height: 23,
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 999,
    padding: 2,
    flexShrink: 0,
    cursor: 'pointer',
    transition: 'background 0.18s ease',
  },
  switchKnob: {
    display: 'block',
    width: 17,
    height: 17,
    borderRadius: '50%',
    background: '#fff',
    boxShadow: '0 1px 4px rgba(0,0,0,0.35)',
    transition: 'transform 0.18s ease',
  },

  greetingInput: {
    width: "100%",
    maxWidth: 420,
    padding: "11px 12px",
    borderRadius: 10,
    border: "1px solid rgba(255,255,255,0.12)",
    outline: "none",
    background: "rgba(255,255,255,0.04)",
    color: "#f3f6ff",
    fontSize: 13,
  },

  stats: {
    display: "flex",
    gap: 20,
  },

  statBox: {
    position: "relative",
    overflow: "hidden",

    flex: 1,
    padding: 22,
    borderRadius: 18,
    textAlign: "center",

    background: `
      linear-gradient(
        145deg,
        rgba(255,255,255,0.05),
        rgba(255,255,255,0.01)
      ),
      rgba(11,16,34,0.24)
    `,

    border: "1px solid rgba(255,255,255,0.06)",

    backdropFilter: "blur(calc(22px * var(--glass-strength, 1)))",
    WebkitBackdropFilter: "blur(calc(22px * var(--glass-strength, 1)))",

    boxShadow:
      "inset 0 1px 0 rgba(255,255,255,0.05), 0 8px 30px rgba(0,0,0,0.18)",
  },

  statGlow: {
    position: "absolute",
    inset: 0,
    background:
      "radial-gradient(circle at top, rgba(91,140,255,0.12), transparent 70%)",
    pointerEvents: "none",
  },

  statValue: {
    position: "relative",
    zIndex: 2,

    fontSize: 30,
    fontWeight: "700",

    background: "linear-gradient(135deg,#dbe4ff,#8b5cf6)",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",

    textShadow: "0 0 30px rgba(139,92,246,0.18)",
  },

  statLabel: {
    position: "relative",
    zIndex: 2,

    marginTop: 6,
    fontSize: 11,
    letterSpacing: "0.12em",
    color: "#7b85ad",
  },

  dangerCard: {
    border: "1px solid rgba(239,68,68,0.18)",

    background: `
      linear-gradient(
        145deg,
        rgba(239,68,68,0.08),
        rgba(239,68,68,0.02)
      ),
      rgba(7,9,22,0.26)
    `,
  },

  resetRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 20,
  },

  dangerText: {
    fontSize: 13,
    color: "#f5b1b1",
    lineHeight: 1.6,
  },

  holdWrapper: {
    position: "relative",
    width: 62,
    height: 62,

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    cursor: "pointer",
  },

  progressRing: {
    position: "absolute",
    inset: 0,
    borderRadius: "50%",
    filter: "blur(7px)",
    opacity: 0.9,
    transition: "0.1s linear",
  },

  resetBtn: {
    position: "relative",
    zIndex: 2,

    width: 46,
    height: 46,
    borderRadius: "50%",
    border: "1px solid rgba(255,255,255,0.10)",

    background: `
      linear-gradient(
        145deg,
        rgba(255,255,255,0.12),
        rgba(255,255,255,0.03)
      ),
      linear-gradient(
        135deg,
        rgba(239,68,68,0.85),
        rgba(220,38,38,0.75)
      )
    `,

    display: "flex",
    alignItems: "center",
    justifyContent: "center",

    color: "#fff",

    backdropFilter: "blur(18px)",
    WebkitBackdropFilter: "blur(18px)",

    boxShadow:
      "0 0 26px rgba(239,68,68,0.28), inset 0 1px 0 rgba(255,255,255,0.10)",

    transition: "0.2s ease",
  },
};
