import React, { useEffect, useMemo, useState } from 'react'
import {
  CalendarDays, Check, ChevronLeft, ChevronRight, Clock3,
  CloudSun, Focus, Folder, Gamepad2, Grid3X3, Plus, RotateCcw, Settings2, X
} from 'lucide-react'
import { useStore } from '../../store/useStore'

const WIDGETS = [
  { id: 'clock', label: 'Clock & Calendar', icon: Clock3 },
  { id: 'tasks', label: 'Quick Tasks', icon: Check },
  { id: 'quickAccess', label: 'Quick Access & Focus', icon: Focus },
  { id: 'weather', label: 'Environment', icon: CloudSun },
]
const TASKS_KEY = 'arcade-home-tasks-v1'

const cardStyle = {
  minWidth: 0,
  minHeight: 196,
  padding: 20,
  borderRadius: 15,
  background: 'linear-gradient(145deg, rgba(255,255,255,.075) 0%, rgba(11,16,34,.56) 100%)',
  backdropFilter: 'blur(calc(24px * var(--glass-strength, 1))) saturate(160%)',
  WebkitBackdropFilter: 'blur(calc(24px * var(--glass-strength, 1))) saturate(160%)',
  border: '1px solid rgba(210,220,255,.13)',
  boxShadow: 'inset 0 1px 0 rgba(255,255,255,.10), 0 8px 28px rgba(0,0,0,.30)',
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
}

const muted = { color: '#D0D8E8', fontSize: 11 }
const iconButton = {
  border: 0,
  color: '#B7C1D8',
  background: 'transparent',
  cursor: 'pointer',
  padding: 4,
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
}

function loadTasks() {
  try {
    const tasks = JSON.parse(localStorage.getItem(TASKS_KEY) || '[]')
    return Array.isArray(tasks) ? tasks : []
  } catch {
    return []
  }
}

function WidgetCard({ id, title, icon: Icon, onRemove, active = false, extraStyle = {}, children }) {
  return (
    <section
      className="aos-widget-card"
      style={{ ...cardStyle, ...extraStyle, zIndex: active ? 12 : 1 }}
      aria-label={title}
    >
      {/* Subtle top specular highlight */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: '12%',
          right: '12%',
          height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.16), transparent)',
          pointerEvents: 'none',
        }}
      />

      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <Icon size={14} color="#8b9fff" />
          <h2
            style={{
              fontSize: 11,
              fontWeight: 600,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: '#cbd5f5',
              margin: 0,
            }}
          >
            {title}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => onRemove(id)}
          aria-label={`Remove ${title}`}
          title="Hide widget"
          style={iconButton}
        >
          <X size={13} />
        </button>
      </header>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        {children}
      </div>
    </section>
  )
}

function ClockWidget(props) {
  const [now, setNow] = useState(() => new Date())
  const [calendarOpen, setCalendarOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState(() => new Date())
  const [viewMonth, setViewMonth] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const daysInMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 0).getDate()
  const firstWeekday = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1).getDay()
  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

  const monthDays = useMemo(
    () =>
      Array.from({ length: firstWeekday + daysInMonth }, (_, index) =>
        index < firstWeekday ? null : index - firstWeekday + 1
      ),
    [firstWeekday, daysInMonth]
  )

  function selectDay(day) {
    setSelectedDate(new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day))
    setCalendarOpen(false)
  }

  return (
    <WidgetCard {...props} active={calendarOpen}>
      <div>
        <div
          style={{
            fontSize: 34,
            fontWeight: 600,
            letterSpacing: '-0.04em',
            fontVariantNumeric: 'tabular-nums',
            lineHeight: 1.05,
            color: '#f4f6ff',
          }}
        >
          {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
        <div style={{ fontSize: 11, color: '#AAB5CC', marginTop: 6 }}>
          Local Kernel Time · IST
        </div>
      </div>

      <div style={{ borderTop: '1px dashed rgba(255,255,255,0.08)', paddingTop: 12, marginTop: 12 }}>
        <button
          type="button"
          onClick={() => {
            setViewMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1))
            setCalendarOpen(open => !open)
          }}
          aria-haspopup="dialog"
          aria-expanded={calendarOpen}
          title="Open calendar"
          style={{
            ...muted,
            padding: '5px 8px',
            marginLeft: -8,
            borderRadius: 8,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            border: 0,
            background: calendarOpen ? 'rgba(91,140,255,0.12)' : 'transparent',
            color: '#cbd5f5',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <CalendarDays size={13} color="#8b9fff" />
          {selectedDate.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
        </button>
      </div>

      {calendarOpen && (
        <div
          role="dialog"
          aria-label="Calendar"
          style={{
            position: 'absolute',
            top: 96,
            left: 14,
            width: 'min(280px, calc(100vw - 60px))',
            padding: 14,
            borderRadius: 13,
            background: 'linear-gradient(145deg, rgba(20,26,46,.98), rgba(10,14,28,.98))',
            border: '1px solid rgba(139,156,255,.24)',
            boxShadow: '0 22px 56px rgba(0,0,0,.62), inset 0 1px rgba(255,255,255,.08)',
            backdropFilter: 'blur(calc(24px * var(--glass-strength, 1)))',
            zIndex: 30,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 11 }}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600 }}>
                {viewMonth.toLocaleDateString([], { month: 'long', year: 'numeric' })}
              </div>
              <div style={{ ...muted, marginTop: 2 }}>Select date</div>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setViewMonth(date => new Date(date.getFullYear(), date.getMonth() - 1, 1))}
                style={{ ...iconButton, color: '#cbd5f3', borderRadius: 6, background: 'rgba(255,255,255,.06)' }}
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setViewMonth(date => new Date(date.getFullYear(), date.getMonth() + 1, 1))}
                style={{ ...iconButton, color: '#cbd5f3', borderRadius: 6, background: 'rgba(255,255,255,.06)' }}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 3, textAlign: 'center' }}>
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, index) => (
              <div key={`${day}-${index}`} style={{ color: '#AAB5CC', fontSize: 10, padding: '5px 0', fontWeight: 600 }}>
                {day}
              </div>
            ))}
            {monthDays.map((day, index) => {
              if (!day) return <span key={`blank-${index}`} />
              const date = new Date(viewMonth.getFullYear(), viewMonth.getMonth(), day)
              const isSelected = sameDay(date, selectedDate)
              const isToday = sameDay(date, now)
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => selectDay(day)}
                  aria-label={date.toLocaleDateString()}
                  aria-pressed={isSelected}
                  style={{
                    height: 29,
                    borderRadius: 7,
                    border: isToday && !isSelected ? '1px solid rgba(91,140,255,.52)' : '1px solid transparent',
                    color: isSelected ? '#fff' : '#d6dcf0',
                    background: isSelected ? 'linear-gradient(135deg, #5b8cff, #8065eb)' : 'transparent',
                    boxShadow: isSelected ? '0 4px 12px rgba(91,140,255,.25)' : 'none',
                    fontSize: 10,
                    cursor: 'pointer',
                  }}
                >
                  {day}
                </button>
              )
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              setSelectedDate(new Date())
              setViewMonth(new Date())
              setCalendarOpen(false)
            }}
            style={{
              marginTop: 10,
              padding: '6px 10px',
              border: 0,
              borderRadius: 6,
              color: '#a8bbff',
              background: 'rgba(91,140,255,.11)',
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: 500,
            }}
          >
            Jump to Today
          </button>
        </div>
      )}
    </WidgetCard>
  )
}

function TasksWidget(props) {
  const [tasks, setTasks] = useState(loadTasks)
  const [draft, setDraft] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
    } catch {}
  }, [tasks])

  function addTask(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setTasks(current => [...current, { id: `${Date.now()}-${Math.random()}`, text, done: false }])
    setDraft('')
  }

  return (
    <WidgetCard {...props}>
      <div>
        <form onSubmit={addTask} style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
          <input
            aria-label="New task"
            value={draft}
            onChange={event => setDraft(event.target.value)}
            placeholder="Add objective…"
            style={{
              flex: 1,
              minWidth: 0,
              color: '#f0f2ff',
              background: 'rgba(255,255,255,.045)',
              border: '1px solid rgba(255,255,255,.08)',
              borderRadius: 8,
              padding: '7px 10px',
              outline: 'none',
              fontSize: 11,
            }}
          />
          <button
            type="submit"
            aria-label="Add task"
            style={{
              ...iconButton,
              color: '#b4c5ff',
              background: 'rgba(91,140,255,0.12)',
              border: '1px solid rgba(91,140,255,0.22)',
              borderRadius: 8,
              padding: '0 9px',
            }}
          >
            <Plus size={14} />
          </button>
        </form>

        <div style={{ maxHeight: 88, overflowY: 'auto', display: 'grid', gap: 6 }}>
          {tasks.length === 0 && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 8,
                border: '1px dashed rgba(255,255,255,0.09)',
                color: '#AAB5CC',
                fontSize: 11,
              }}
            >
              No active tasks queued.
            </div>
          )}
          {tasks.map(task => (
            <div
              key={task.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 11,
                padding: '3px 4px',
              }}
            >
              <input
                type="checkbox"
                checked={task.done}
                onChange={() =>
                  setTasks(current =>
                    current.map(item => (item.id === task.id ? { ...item, done: !item.done } : item))
                  )
                }
                aria-label={`Complete ${task.text}`}
                style={{ accentColor: '#8B5CF6', cursor: 'pointer' }}
              />
              <span
                style={{
                  flex: 1,
                  textDecoration: task.done ? 'line-through' : 'none',
                  opacity: task.done ? 0.45 : 1,
                  color: '#e6ebff',
                }}
              >
                {task.text}
              </span>
              <button
                onClick={() => setTasks(current => current.filter(item => item.id !== task.id))}
                aria-label={`Delete ${task.text}`}
                style={iconButton}
              >
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      </div>

      {tasks.length > 0 && (
        <div
          style={{
            ...muted,
            borderTop: '1px dashed rgba(255,255,255,0.08)',
            paddingTop: 10,
            marginTop: 10,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span>{tasks.filter(task => !task.done).length} remaining</span>
          <span>{Math.round((tasks.filter(t => t.done).length / tasks.length) * 100)}% done</span>
        </div>
      )}
    </WidgetCard>
  )
}

function QuickAccessWidget(props) {
  const setActivePage = useStore(state => state.setActivePage)
  const recent = useStore(state => state.recentLaunches[0])
  const launchItem = useStore(state => state.launchItem)

  const totalSeconds = 25 * 60
  const [seconds, setSeconds] = useState(totalSeconds)
  const [running, setRunning] = useState(false)

  useEffect(() => {
    if (!running) return undefined
    const timer = setInterval(() => setSeconds(value => Math.max(0, value - 1)), 1000)
    return () => clearInterval(timer)
  }, [running])

  useEffect(() => {
    if (seconds === 0 && running) setRunning(false)
  }, [seconds, running])

  const shortcuts = [
    { label: 'Apps', page: 'apps', icon: Grid3X3 },
    { label: 'Files', page: 'files', icon: Folder },
    { label: 'Games', page: 'games', icon: Gamepad2 },
    { label: 'Settings', page: 'settings', icon: Settings2 },
  ]

  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  const progressPct = ((totalSeconds - seconds) / totalSeconds) * 100

  return (
    <WidgetCard
      {...props}
      extraStyle={
        running
          ? {
              borderColor: 'rgba(139, 92, 246, 0.36)',
              boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.1), 0 0 28px rgba(139,92,246,0.14)',
            }
          : {}
      }
    >
      {/* Workspace Shortcut Pills */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
        {shortcuts.map(({ label, page, icon: Icon }) => (
          <button
            key={page}
            onClick={() => setActivePage(page)}
            style={{
              display: 'grid',
              justifyItems: 'center',
              gap: 6,
              padding: '9px 4px',
              borderRadius: 9,
              border: '1px solid rgba(255,255,255,.065)',
              background: 'rgba(255,255,255,.03)',
              color: '#dce2f6',
              fontSize: 10,
              cursor: 'pointer',
            }}
          >
            <Icon size={14} color="#8b9fff" />
            {label}
          </button>
        ))}
      </div>

      {/* Focus Sprint Timer + Tactile Progress Bar */}
      <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed rgba(255,255,255,.08)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <span style={{ ...muted, display: 'flex', alignItems: 'center', gap: 6 }}>
            Focus Sprint
            <strong style={{ color: '#f2f5ff', fontSize: 12, fontVariantNumeric: 'tabular-nums' }}>{mmss}</strong>
          </span>

          <div style={{ display: 'flex', gap: 5 }}>
            <button
              onClick={() => setRunning(value => !value)}
              style={{
                border: '1px solid rgba(139,92,246,0.28)',
                background: running ? 'rgba(139,92,246,0.22)' : 'rgba(91,140,255,0.12)',
                color: '#f2f5ff',
                padding: '4px 10px',
                borderRadius: 7,
                cursor: 'pointer',
                fontSize: 10,
                fontWeight: 500,
              }}
            >
              {running ? 'Pause' : seconds === 0 ? 'Done' : 'Start'}
            </button>
            <button
              onClick={() => {
                setSeconds(totalSeconds)
                setRunning(false)
              }}
              title="Reset timer"
              style={iconButton}
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        {/* Sleek gradient progress track */}
        <div
          style={{
            height: 4,
            width: '100%',
            borderRadius: 99,
            background: 'rgba(255,255,255,0.06)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${progressPct}%`,
              background: 'linear-gradient(90deg, #5b8cff 0%, #8B5CF6 100%)',
              transition: 'width 0.4s ease',
            }}
          />
        </div>

        {recent && (
          <button
            onClick={() => launchItem(recent, recent.type)}
            style={{
              marginTop: 9,
              width: '100%',
              textAlign: 'left',
              border: 0,
              padding: 0,
              color: '#8f9bb5',
              background: 'transparent',
              fontSize: 10,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            Resume last: <span style={{ color: '#cbd5f5' }}>{recent.name}</span>
          </button>
        )}
      </div>
    </WidgetCard>
  )
}

function WeatherWidget(props) {
  return (
    <WidgetCard {...props}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          padding: '12px 14px',
          borderRadius: 10,
          border: '1px dashed rgba(255,255,255,0.1)',
          background: 'rgba(255,255,255,0.015)',
        }}
      >
        <CloudSun size={24} color="#839cff" strokeWidth={1.5} />
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: '#e4e9fb' }}>Telemetry Standby</div>
          <div style={{ ...muted, marginTop: 3 }}>Connect a weather feed in Settings.</div>
        </div>
      </div>

      <div style={{ ...muted, fontSize: 10, color: '#AAB5CC' }}>
        Region · Bengaluru, IN
      </div>
    </WidgetCard>
  )
}

const COMPONENTS = {
  clock: ClockWidget,
  tasks: TasksWidget,
  quickAccess: QuickAccessWidget,
  weather: WeatherWidget,
}

export default function HomeDashboardWidgets({ visibleWidgets, onRemove }) {
  if (!visibleWidgets.length) {
    return (
      <section
        style={{
          padding: '22px 18px',
          borderRadius: 13,
          border: '1px dashed rgba(255,255,255,0.11)',
          color: '#B7C1D8',
          fontSize: 12,
          textAlign: 'center',
        }}
      >
        All workspace widgets are hidden. Click <strong style={{ color: '#dbe2fa' }}>Customize</strong> at the top right to restore them.
      </section>
    )
  }

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: 18,
      }}
    >
      {WIDGETS.filter(widget => visibleWidgets.includes(widget.id)).map(({ id, label, icon }) => {
        const Component = COMPONENTS[id]
        return <Component key={id} id={id} title={label} icon={icon} onRemove={onRemove} />
      })}
    </div>
  )
}

export function CustomizeWidgets({ visibleWidgets, onToggle, onRestore }) {
  const [open, setOpen] = useState(false)

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(value => !value)}
        aria-expanded={open}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 7,
          color: '#dbe2fa',
          background: 'rgba(255,255,255,.045)',
          border: '1px solid rgba(255,255,255,.09)',
          borderRadius: 9,
          padding: '7px 12px',
          fontSize: 11,
          cursor: 'pointer',
        }}
      >
        <Settings2 size={13} color="#8b9fff" />
        Customize
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            zIndex: 30,
            top: 'calc(100% + 8px)',
            right: 0,
            width: 236,
            padding: 14,
            borderRadius: 12,
            background: 'rgba(11, 15, 30, 0.97)',
            border: '1px solid rgba(139, 92, 246, 0.22)',
            boxShadow: '0 18px 46px rgba(0,0,0,.55)',
            backdropFilter: 'blur(calc(24px * var(--glass-strength, 1)))',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong style={{ fontSize: 11, letterSpacing: '0.04em' }}>WORKSPACE WIDGETS</strong>
            <button onClick={() => setOpen(false)} aria-label="Close customization" style={iconButton}>
              <X size={13} />
            </button>
          </div>
          {WIDGETS.map(({ id, label }) => (
            <label
              key={id}
              style={{
                display: 'flex',
                gap: 9,
                alignItems: 'center',
                padding: '7px 2px',
                fontSize: 11,
                color: '#d3d8e8',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={visibleWidgets.includes(id)}
                onChange={() => onToggle(id)}
                style={{ accentColor: '#8B5CF6' }}
              />
              {label}
            </label>
          ))}
          <button
            onClick={onRestore}
            style={{
              width: '100%',
              marginTop: 9,
              padding: '7px 9px',
              borderRadius: 8,
              border: '1px solid rgba(91,140,255,.24)',
              background: 'rgba(91,140,255,.10)',
              color: '#b4c5ff',
              fontSize: 10,
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            Restore all widgets
          </button>
        </div>
      )}
    </div>
  )
}
