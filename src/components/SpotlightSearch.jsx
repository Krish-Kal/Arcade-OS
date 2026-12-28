import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AppWindow, Gamepad2, Globe2, Grid3X3, Mic, Search, Sparkles, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import { openExternalUrl, resolveWebTarget } from '../ai/webSearch'
import { getCommandSuggestions, parseVoiceCommand } from '../ai/voiceCommandEngine'

const isElectron = typeof window !== 'undefined' && window.arcadeOS
const COMMAND_INTENT = /^(?:open|launch|start|show|search|find|create|make|minimize|disable|enable|turn|resume|go to|navigate|set)\b/i

export default function SpotlightSearch({ quickLinks = [] }) {
  const apps = useStore(state => state.apps)
  const games = useStore(state => state.games)
  const recentLaunches = useStore(state => state.recentLaunches)
  const commandHistory = useStore(state => state.commandHistory)
  const launchItem = useStore(state => state.launchItem)
  const setActivePage = useStore(state => state.setActivePage)
  const addNotification = useStore(state => state.addNotification)
  const setAICommandState = useStore(state => state.setAICommandState)
  const rememberCommand = useStore(state => state.rememberCommand)

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [selectedResult, setSelectedResult] = useState(0)
  const [installedApps, setInstalledApps] = useState([])
  const inputRef = useRef(null)

  useEffect(() => {
    if (!isElectron?.apps?.listInstalled) return
    let active = true
    isElectron.apps.listInstalled().then(items => {
      if (active) setInstalledApps(Array.isArray(items) ? items : [])
    }).catch(() => {})
    return () => { active = false }
  }, [])

  const commandSuggestions = useMemo(
    () => getCommandSuggestions({ apps, games, commandHistory }),
    [apps, games, commandHistory]
  )

  const recommendations = useMemo(() => [
    ...commandSuggestions.slice(0, 4).map((name, index) => ({ id: `suggestion-${index}`, type: 'suggestion', name, query: name })),
    ...quickLinks.slice(0, 3).map(link => ({ ...link, id: `quick-${link.id}`, linkType: link.type, type: 'quick-link' })),
  ], [commandSuggestions, quickLinks])

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return []
    const localMatches = [
      ...apps.filter(item => item.name?.toLowerCase().includes(term)).map(item => ({ ...item, type: 'app' })),
      ...installedApps.filter(item => item.name?.toLowerCase().includes(term)),
      ...games.filter(item => item.name?.toLowerCase().includes(term)).map(item => ({ ...item, type: 'game' })),
    ].slice(0, 6)
    const savedMatches = quickLinks
      .filter(link => `${link.name} ${link.target}`.toLowerCase().includes(term))
      .map(link => ({ ...link, linkType: link.type, type: 'quick-link' }))
      .slice(0, 4)
    const commandMatches = commandSuggestions
      .filter(name => name.toLowerCase().includes(term))
      .slice(0, 3)
      .map((name, index) => ({ id: `command-${index}`, type: 'suggestion', name, query: name }))
    return [
      ...localMatches,
      ...savedMatches,
      ...commandMatches,
      ...(COMMAND_INTENT.test(query.trim()) ? [{ id: 'run-command', type: 'command', query: query.trim(), name: `Run VAULT command: ${query.trim()}` }] : []),
      { id: 'web-search', type: 'web', query: query.trim(), name: resolveWebTarget(query).kind === 'url'
        ? `Open ${resolveWebTarget(query).url} in browser`
        : `Search the web for '${query.trim()}'` },
    ]
  }, [apps, games, installedApps, query, quickLinks, commandSuggestions])

  useEffect(() => {
    const focusSpotlight = () => {
      setOpen(true)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
    const closeSpotlight = () => setOpen(false)
    const handleKeys = event => {
      const activeTag = document.activeElement?.tagName
      const isTyping = activeTag === 'INPUT' || activeTag === 'TEXTAREA'
      if (event.key === '/' && !isTyping) {
        event.preventDefault()
        focusSpotlight()
      }
    }
    window.addEventListener('arcade:focus-spotlight', focusSpotlight)
    window.addEventListener('arcade:close-spotlight', closeSpotlight)
    window.addEventListener('keydown', handleKeys)
    return () => {
      window.removeEventListener('arcade:focus-spotlight', focusSpotlight)
      window.removeEventListener('arcade:close-spotlight', closeSpotlight)
      window.removeEventListener('keydown', handleKeys)
    }
  }, [])

  const executeVaultCommand = async raw => {
    const command = parseVoiceCommand(raw, { apps, games, recentLaunches })
    setAICommandState({ listening: false, processing: true, lastCommand: raw, response: command.response || 'Working.' })
    let result = { success: true }
    try {
      switch (command.type) {
        case 'wake':
        case 'clarify':
          break
        case 'chrome':
          result = await openExternalUrl(command.url, 'chrome')
          break
        case 'edge':
          result = await openExternalUrl(command.url, 'edge')
          break
        case 'open-app':
          result = isElectron
            ? await window.arcadeOS.ai.openApp(command.name)
            : { success: false, error: 'Desktop app launching requires Electron.' }
          break
        case 'launch-library':
          await launchItem(command.item, command.item.type)
          break
        case 'create-folder':
          result = isElectron
            ? await window.arcadeOS.ai.createFolder(command.name, command.location)
            : { success: false, error: 'Folder creation requires Electron.' }
          break
        case 'create-text-file':
          result = isElectron
            ? await window.arcadeOS.ai.createTextFile(command.name, command.location)
            : { success: false, error: 'File creation requires Electron.' }
          break
        case 'open-folder':
          result = isElectron
            ? await window.arcadeOS.ai.openFolder(command.location)
            : { success: false, error: 'Folder opening requires Electron.' }
          break
        case 'open-file':
          result = isElectron
            ? await window.arcadeOS.ai.openFile(command.name)
            : { success: false, error: 'File opening requires Electron.' }
          break
        case 'window':
          if (command.action === 'minimize' && isElectron) await window.arcadeOS.window.minimize()
          break
        case 'startup':
          result = isElectron
            ? await window.arcadeOS.ai.setStartup(command.enabled)
            : { success: false, error: 'Startup control requires Electron.' }
          break
        case 'navigate':
          setActivePage(command.page)
          break
        default:
          result = { success: false, error: 'Command not understood.' }
      }
    } catch (error) {
      result = { success: false, error: error.message }
    }
    const response = result.success ? command.response || 'Done.' : result.error
    setAICommandState({ listening: false, processing: false, response })
    rememberCommand(raw, { type: command.type, success: result.success })
    addNotification({ type: result.success ? 'info' : 'warning', message: response })
    setQuery('')
    setOpen(false)
  }

  const launchQuickLink = async item => {
    try {
      const result = item.linkType === 'url'
        ? await openExternalUrl(item.target, 'chrome')
        : await window.arcadeOS?.launch?.open?.(item.target)
      if (!result?.success) addNotification({ type: 'warning', message: result?.error || 'Could not open that quick link.' })
    } catch (error) {
      addNotification({ type: 'warning', message: error.message || 'Could not open that quick link.' })
    }
    setQuery('')
    setOpen(false)
  }

  const openResult = async item => {
    if (item.type === 'suggestion' || item.type === 'command') {
      await executeVaultCommand(item.query || item.name)
      return
    }
    if (item.type === 'quick-link') {
      await launchQuickLink(item)
      return
    }
    if (item.type === 'web') {
      const { url } = resolveWebTarget(item.query)
      const result = await openExternalUrl(url, 'chrome')
      if (!result?.success) addNotification({ type: 'warning', message: result?.error || 'Could not open the browser.' })
    } else if (item.type === 'installed-app') {
      const result = await window.arcadeOS.apps.launchInstalled(item.appId)
      if (!result?.success) addNotification({ type: 'warning', message: result?.error || `Could not open ${item.name}.` })
    } else {
      await launchItem(item, item.type)
    }
    setQuery('')
    setOpen(false)
  }

  const submit = () => {
    const raw = query.trim()
    if (!raw) return
    if (COMMAND_INTENT.test(raw)) {
      executeVaultCommand(raw)
      return
    }
    openResult(results[selectedResult] || results[0])
  }

  const handleKeyDown = event => {
    if (event.key === 'Escape') {
      setQuery('')
      setOpen(false)
      inputRef.current?.blur()
    } else if (event.key === 'ArrowDown' && (query.trim() ? results.length : recommendations.length)) {
      event.preventDefault()
      const count = query.trim() ? results.length : recommendations.length
      setSelectedResult(index => (index + 1) % count)
    } else if (event.key === 'ArrowUp' && (query.trim() ? results.length : recommendations.length)) {
      event.preventDefault()
      const count = query.trim() ? results.length : recommendations.length
      setSelectedResult(index => (index - 1 + count) % count)
    } else if (event.key === 'Enter') {
      if (query.trim()) submit()
      else if (recommendations[selectedResult]) openResult(recommendations[selectedResult])
    }
  }

  const visibleItems = query.trim() ? results : recommendations

  return (
    <div className={`spotlight-search ${open ? 'is-open' : ''}`}>
      {open && <div className="spotlight-backdrop" onMouseDown={() => setOpen(false)} aria-hidden="true" />}
      <div className="spotlight-control-row">
      <div className="aos-spotlight" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '0 10px 0 18px' }}>
        <Search size={15} color="#9AA3B2" style={{ flexShrink: 0 }} />
        <input
          ref={inputRef}
          id="home-library-search"
          value={query}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 160)}
          onChange={event => { setQuery(event.target.value); setSelectedResult(0) }}
          onKeyDown={handleKeyDown}
          placeholder={'Search apps, games, websites, or type a VAULT command\u2026'}
          aria-label="Search apps, games, websites, or run a VAULT command"
        />
        {query ? (
          <button className="spotlight-clear" onMouseDown={event => event.preventDefault()} onClick={() => { setQuery(''); setSelectedResult(0); inputRef.current?.focus() }} aria-label="Clear search"><X size={14} /></button>
        ) : <kbd className="spotlight-shortcut" style={{ flexShrink: 0, marginLeft: 8, padding: '5px 8px', borderRadius: 6, fontSize: 11, lineHeight: 1 }}>{'\u2318'}K</kbd>}
      </div>
      <button className="spotlight-ptt" type="button" disabled title="Voice unavailable" aria-label="Push to talk unavailable">
        <Mic size={16} />
        <span>Talk</span>
      </button>
      </div>

      {open && (visibleItems.length > 0 || query.trim()) && (
        <div className="spotlight-dropdown" role="listbox" style={{ padding: 12, textAlign: 'left', overflow: 'hidden' }}>
          <div className="spotlight-dropdown-heading" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '4px 6px 12px', whiteSpace: 'nowrap' }}>
            <span>{query.trim() ? 'Matches & actions' : 'Recommended'}</span>
            <span>{query.trim() ? '\u2191 \u2193 navigate \u00b7 enter open' : 'QUICK ACCESS'}</span>
          </div>
          {!query.trim() ? (
            <div className="spotlight-recommendations" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 200px), 1fr))', columnGap: 0, rowGap: 12 }}>
              {recommendations.map((item, index) => (
                <button key={`${item.type}-${item.id}`} title={item.name} onMouseDown={event => event.preventDefault()} onMouseEnter={() => setSelectedResult(index)} onClick={() => openResult(item)} className={selectedResult === index ? 'is-selected' : ''} style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', textAlign: 'left' }}>
                  {item.type === 'suggestion' ? <Sparkles size={12} style={{ flexShrink: 0 }} /> : item.linkType === 'url' ? <Globe2 size={12} style={{ flexShrink: 0 }} /> : <AppWindow size={12} style={{ flexShrink: 0 }} />}
                  <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="spotlight-result-list" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {visibleItems.map((item, index) => (
                <button key={`${item.type}-${item.id}`} title={item.name} style={{ minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', textAlign: 'left' }} role="option" aria-selected={selectedResult === index} onMouseDown={event => event.preventDefault()} onMouseEnter={() => setSelectedResult(index)} onClick={() => openResult(item)} className={`spotlight-result-row ${selectedResult === index ? 'is-selected' : ''}`}>
                  {item.type === 'web' ? <Search size={14} />
                    : item.type === 'game' ? <Gamepad2 size={14} />
                      : item.type === 'quick-link' ? item.linkType === 'url' ? <Globe2 size={14} /> : <AppWindow size={14} />
                        : item.type === 'suggestion' || item.type === 'command' ? <Sparkles size={14} />
                          : item.type === 'installed-app' ? <AppWindow size={14} /> : <Grid3X3 size={14} />}
                  <span className="spotlight-result-name" style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.name}</span>
                  <small style={{ flexShrink: 0 }}>{item.type === 'web' ? 'WEB' : item.type === 'suggestion' || item.type === 'command' ? 'VAULT' : item.type === 'quick-link' ? (item.linkType === 'url' ? 'LINK' : 'APP LINK') : item.type === 'installed-app' ? 'INSTALLED APP' : item.type}</small>
                </button>
              ))}
            </div>
          )}
          {query.trim() && results.length === 1 && results[0].type === 'web' && <div className="spotlight-empty-hint" style={{ padding: '10px 6px 2px' }}>No local matches. Search the web instead.</div>}
        </div>
      )}
    </div>
  )
}
