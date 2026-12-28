import React, { useEffect, useState } from 'react'
import {
  Sparkles, Cpu, MemoryStick, HardDrive, MonitorSmartphone,
  Wifi, BatteryCharging, Battery, ListTree, Info
} from 'lucide-react'

const api = typeof window !== 'undefined' ? window.arcadeOS : null

// Desktop app: ask Electron. Browser: ask the Vite dev server (statsPlugin.cjs)
const readStats = async () => {
  if (api?.system?.stats) return api.system.stats()

  const res = await fetch('/__stats')
  if (!res.ok) throw new Error(`stats server replied ${res.status}`)
  return res.json()
}

const bytes = (n) => {
  if (n == null) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let i = 0
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(i < 2 ? 0 : 1)} ${units[i]}`
}

const rate = (n) => (n == null || n < 0 ? '—' : `${bytes(n)}/s`)

const duration = (seconds) => {
  const d = Math.floor(seconds / 86400)
  const h = Math.floor((seconds % 86400) / 3600)
  const m = Math.floor((seconds % 3600) / 60)
  return [d && `${d}d`, (d || h) && `${h}h`, `${m}m`].filter(Boolean).join(' ')
}

// Turns amber, then red, as something fills up
const level = (pct, color) => (pct >= 90 ? '#F87171' : pct >= 75 ? '#FBBF24' : color)

export default function StatsPanel() {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let alive = true
    let timer

    // Waits for each reply before asking again, so requests never pile up
    const poll = async () => {
      try {
        const next = await readStats()
        if (!alive) return
        setData(next)
        setError(null)
      } catch (e) {
        if (alive) {
          setError(api?.system?.stats
            ? `Could not read system stats: ${e.message}`
            : 'No stats yet. Add statsPlugin to your Vite config and restart the dev server.')
        }
      }
      if (alive) timer = setTimeout(poll, 1500)
    }

    poll()

    return () => {
      alive = false
      clearTimeout(timer)
    }
  }, [])

  const { cpu, memory, disks = [], gpus = [], displays = [], network, battery, processes = [], system } = data || {}

  const memPct = memory?.total ? (memory.used / memory.total) * 100 : 0
  const swapPct = memory?.swapTotal ? (memory.swapUsed / memory.swapTotal) * 100 : 0
  const primaryDisk = disks[0]

  return (
    <div style={styles.wrapper}>

      <div style={styles.header}>
        <Sparkles size={14} color="#a78bfa" />
        <span style={styles.headerText}>SYSTEM MONITOR (LIVE)</span>
      </div>

      {(error || !data) && (
        <div style={styles.panelSoft}>
          <div style={styles.gameMeta}>{error || 'Reading your system…'}</div>
        </div>
      )}

      {data && (
        <>
          <div style={styles.summaryGrid}>
            <CompactStat label="CPU" value={cpu ? `${Math.round(cpu.usage ?? 0)}%` : '—'} />
            <CompactStat label="MEMORY" value={memory ? `${Math.round(memPct)}%` : '—'} />
            <CompactStat label="STORAGE" value={primaryDisk ? `${Math.round(primaryDisk.pct)}%` : '—'} />
          </div>

          <details style={styles.details}>
            <summary style={styles.detailsSummary}>More system details</summary>
            <div style={styles.detailsGrid}>
          {cpu && (
            <Section icon={<Cpu size={14} />} title="PROCESSOR" color="#7C6CF2">
              <div style={styles.gameName}>{cpu.name}</div>
              <div style={{ ...styles.gameMeta, marginBottom: 10 }}>
                {cpu.physicalCores} cores · {cpu.threads} threads
              </div>
              <Bar label="Total Usage" value={cpu.usage ?? 0} color="#7C6CF2" />

              <div style={styles.cores}>
                {cpu.perCore.map((v, i) => (
                  <div key={i} style={styles.core} title={`Thread ${i + 1}: ${Math.round(v)}%`}>
                    <div style={{ ...styles.coreFill, height: `${v}%`, background: level(v, '#7C6CF2') }} />
                  </div>
                ))}
              </div>

              {cpu.speed && <Row label="Clock Speed" value={`${cpu.speed.toFixed(2)} GHz`} />}
              <Row label="Temperature" value={cpu.temp ? `${Math.round(cpu.temp)} °C` : 'Not reported'} />
            </Section>
          )}

          {memory && (
            <Section icon={<MemoryStick size={14} />} title="MEMORY" color="#34D399">
              <Bar label="RAM" value={memPct} color="#34D399" />
              <Row label="In Use" value={`${bytes(memory.used)} of ${bytes(memory.total)}`} />
              <Row label="Available" value={bytes(memory.available)} />
              {memory.swapTotal > 0 && (
                <Row label="Swap" value={`${bytes(memory.swapUsed)} of ${bytes(memory.swapTotal)} (${Math.round(swapPct)}%)`} />
              )}
            </Section>
          )}

          {disks.length > 0 && (
            <Section icon={<HardDrive size={14} />} title="STORAGE" color="#38BDF8">
              {disks.map(d => (
                <div key={d.mount} style={{ marginBottom: 6 }}>
                  <Bar label={`${d.mount} (${d.type})`} value={d.pct} color="#38BDF8" />
                  <div style={{ ...styles.gameMeta, marginTop: -8 }}>
                    {bytes(d.free)} free · {bytes(d.used)} used · {bytes(d.size)} total
                  </div>
                </div>
              ))}
            </Section>
          )}

          {(gpus.length > 0 || displays.length > 0) && (
            <Section icon={<MonitorSmartphone size={14} />} title="GRAPHICS" color="#F472B6">
              {gpus.map((g, i) => (
                <div key={i} style={{ marginBottom: 8 }}>
                  <div style={styles.gameName}>{g.name}</div>
                  {g.vram && <Row label="Video Memory" value={bytes(g.vram)} />}
                  {g.usage != null && <Bar label="GPU Usage" value={g.usage} color="#F472B6" />}
                  {g.temp != null && <Row label="Temperature" value={`${g.temp} °C`} />}
                </div>
              ))}
              {displays.map((d, i) => (
                <Row
                  key={i}
                  label={`Display ${i + 1}`}
                  value={`${d.width} × ${d.height}${d.hz ? ` @ ${d.hz} Hz` : ''}`}
                />
              ))}
            </Section>
          )}

          {network && (
            <Section icon={<Wifi size={14} />} title="NETWORK" color="#38BDF8">
              <Row label="Interface" value={network.iface} />
              <Row label="Download" value={rate(network.down)} />
              <Row label="Upload" value={rate(network.up)} />
            </Section>
          )}

          {battery && (
            <Section
              icon={battery.charging ? <BatteryCharging size={14} /> : <Battery size={14} />}
              title="BATTERY"
              color="#34D399"
            >
              {/* a low battery is the warning case, so no fill-up colours here */}
              <Bar
                label={battery.charging ? 'Charging' : 'Charge'}
                value={battery.pct}
                color={battery.pct <= 20 ? '#F87171' : '#34D399'}
                fixedColor
              />
              {!battery.charging && battery.minutes && (
                <Row label="Time Left" value={duration(battery.minutes * 60)} />
              )}
            </Section>
          )}

          {processes.length > 0 && (
            <Section icon={<ListTree size={14} />} title="TOP MEMORY USERS" color="#a78bfa">
              {processes.map(p => (
                <Row key={p.pid} label={p.name} value={bytes(p.mem)} />
              ))}
            </Section>
          )}

          {system && (
            <Section icon={<Info size={14} />} title="SYSTEM" color="#c4b5fd">
              {system.os && <Row label="OS" value={system.os} />}
              <Row label="Architecture" value={system.arch} />
              <Row label="Hostname" value={system.hostname} />
              <Row label="Uptime" value={duration(system.uptime)} />
            </Section>
          )}
            </div>
          </details>
        </>
      )}
    </div>
  )
}

function CompactStat({ label, value }) {
  return (
    <div style={styles.compactStat}>
      <span style={styles.compactLabel}>{label}</span>
      <strong style={styles.compactValue}>{value}</strong>
    </div>
  )
}

/* ---------- PARTS ---------- */
function Section({ icon, title, color, children }) {
  return (
    <div style={styles.panel}>
      <div style={{ ...styles.panelTitle, color }}>
        {icon}
        <span>{title}</span>
      </div>
      {children}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div style={styles.row}>
      <span style={styles.rowLabel}>{label}</span>
      <span style={styles.rowValue}>{value}</span>
    </div>
  )
}

function Bar({ label, value, color, fixedColor }) {
  const pct = Math.min(100, Math.max(0, value || 0))
  const fill = fixedColor ? color : level(pct, color)

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={styles.progressTop}>
        <span>{label}</span>
        <span style={{ color: '#E6E9F5' }}>{Math.round(pct)}%</span>
      </div>

      <div style={styles.bar}>
        <div
          style={{
            ...styles.barFill,
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${fill}, rgba(255,255,255,0.35), ${fill})`,
            boxShadow: `0 0 ${10 + pct * 0.2}px ${fill}`
          }}
        />
        <div style={styles.barGlass} />
      </div>
    </div>
  )
}

/* ---------- STYLES ---------- */
const styles = {
  wrapper: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    padding: 12,
    borderRadius: 16,
    color: '#e5e7eb',

    background: `
      radial-gradient(circle at 20% 10%, rgba(124,108,242,0.25), transparent 45%),
      radial-gradient(circle at 80% 90%, rgba(56,189,248,0.18), transparent 50%),
      radial-gradient(circle at 50% 50%, rgba(52,211,153,0.08), transparent 60%),
      linear-gradient(160deg, rgba(18,18,26,0.9), rgba(10,10,14,0.95))
    `,

    backdropFilter: 'blur(16px)',
    border: '1px solid rgba(255,255,255,0.06)'
  },

  summaryGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
    gap: 8,
  },

  compactStat: {
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
    minWidth: 0,
    padding: '10px 11px',
    borderRadius: 10,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.07)',
  },

  compactLabel: {
    fontSize: 9,
    letterSpacing: '0.12em',
    color: '#9AA3B2',
  },

  compactValue: {
    fontSize: 16,
    color: '#E6E9F5',
  },

  details: {
    minWidth: 0,
  },

  detailsSummary: {
    cursor: 'pointer',
    padding: '8px 2px 2px',
    color: '#c4b5fd',
    fontSize: 11,
    userSelect: 'none',
  },

  detailsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
    alignItems: 'stretch',
    gridAutoRows: '1fr',
    gap: 12,
    marginTop: 10,
  },

  header: {
    display: 'flex',
    gap: 8,
    alignItems: 'center'
  },

  headerText: {
    fontSize: 10,
    letterSpacing: '0.3em',
    color: '#c4b5fd'
  },

  panel: {
    minWidth: 0,
    height: '100%',
    boxSizing: 'border-box',
    padding: 16,
    borderRadius: 14,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.08)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.025)',
  },

  panelSoft: {
    padding: 14,
    borderRadius: 14,
    background: 'rgba(255,255,255,0.03)',
    border: '1px solid rgba(255,255,255,0.06)'
  },

  panelTitle: {
    display: 'flex',
    gap: 8,
    alignItems: 'center',
    fontSize: 10,
    letterSpacing: '0.25em',
    marginBottom: 10
  },

  row: {
    display: 'flex',
    justifyContent: 'space-between',
    gap: 12,
    fontSize: 12,
    padding: '6px 0'
  },

  rowLabel: {
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    minWidth: 0
  },

  rowValue: {
    textAlign: 'right'
  },

  gameName: {
    fontSize: 13,
    fontWeight: 600
  },

  gameMeta: {
    fontSize: 11,
    opacity: 0.6
  },

  cores: {
    display: 'flex',
    gap: 3,
    height: 32,
    marginBottom: 6
  },

  core: {
    flex: 1,
    display: 'flex',
    alignItems: 'flex-end',
    borderRadius: 3,
    overflow: 'hidden',
    background: 'rgba(255,255,255,0.06)'
  },

  coreFill: {
    width: '100%',
    transition: 'height 0.2s linear'
  },

  progressTop: {
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: 11,
    marginBottom: 4
  },

  bar: {
    height: 6,
    borderRadius: 999,
    position: 'relative',
    overflow: 'hidden',
    background: 'rgba(255,255,255,0.06)'
  },

  barFill: {
    height: '100%',
    borderRadius: 999,
    transition: 'width 0.2s linear'
  },

  barGlass: {
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(to bottom, rgba(255,255,255,0.25), transparent 40%)'
  }
}
