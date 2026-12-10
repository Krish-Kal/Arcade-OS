import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Mic, Search, Sparkles, X } from 'lucide-react'
import { useStore } from '../store/useStore'
import { getCommandSuggestions, parseVoiceCommand } from '../ai/voiceCommandEngine'
import { openExternalUrl } from '../ai/webSearch'

const isElectron = typeof window !== 'undefined' && window.arcadeOS
const SpeechRecognition = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition)
const hasElectronVoice = typeof window !== 'undefined' && typeof window.arcadeOS?.ai?.listenOnce === 'function'

function speak(text) {
  if (!text || typeof window === 'undefined' || !window.speechSynthesis) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.rate = 0.96
  utterance.pitch = 0.82
  utterance.volume = 0.55
  window.speechSynthesis.speak(utterance)
}

export default function AmbientCommandLayer() {
  const apps = useStore(state => state.apps)
  const games = useStore(state => state.games)
  const recentLaunches = useStore(state => state.recentLaunches)
  const commandHistory = useStore(state => state.commandHistory)
  const aiCommandState = useStore(state => state.aiCommandState)
  const setAICommandState = useStore(state => state.setAICommandState)
  const rememberCommand = useStore(state => state.rememberCommand)
  const launchItem = useStore(state => state.launchItem)
  const setActivePage = useStore(state => state.setActivePage)
  const addNotification = useStore(state => state.addNotification)

  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [voiceSupported] = useState(Boolean(SpeechRecognition))
  const voiceAvailable = voiceSupported || hasElectronVoice
  const recognitionRef = useRef(null)
  const listeningRef = useRef(false)
  const voiceStartedAtRef = useRef(0)
  const voiceRequestRef = useRef(0)
  const desktopVoiceErrorRef = useRef('')

  const suggestions = useMemo(() => getCommandSuggestions({ apps, games, commandHistory }), [apps, games, commandHistory])

  useEffect(() => {
    const handleKey = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
        event.preventDefault()
        setOpen(true)
      }
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  useEffect(() => {
    if (!isElectron || !window.arcadeOS.ai?.onQuickCommand) return
    window.arcadeOS.ai.onQuickCommand(() => setOpen(true))
  }, [])

  useEffect(() => {
    if (!voiceSupported) return

    const recognition = new SpeechRecognition()
    recognition.continuous = false
    recognition.interimResults = false
    const preferredLanguage = typeof navigator !== 'undefined' && /^en(-|$)/i.test(navigator.language || '')
      ? navigator.language
      : 'en-IN'
    recognition.lang = preferredLanguage
    recognition.maxAlternatives = 3

    recognition.onstart = () => {
      listeningRef.current = true
      voiceStartedAtRef.current = Date.now()
      console.info('[VAULT voice] microphone capture started', { engine: 'Web Speech', language: recognition.lang })
      setAICommandState({ listening: true, response: 'Listening.' })
    }

    recognition.onend = () => {
      listeningRef.current = false
      setAICommandState({ listening: false })
    }

    recognition.onerror = (event) => {
      if (!listeningRef.current) return
      listeningRef.current = false
      console.warn('[VAULT voice] browser recognition failed', { engine: 'Web Speech', error: event?.error || 'unknown', latencyMs: voiceStartedAtRef.current ? Date.now() - voiceStartedAtRef.current : null })
      const messages = {
        'not-allowed': 'Microphone access was denied.',
        'service-not-allowed': 'Speech recognition is blocked by this browser.',
        'audio-capture': 'No microphone was found.',
        network: 'Speech recognition service is unavailable.',
        'no-speech': 'No speech detected. Try again.',
      }
      const browserError = messages[event?.error] || `Voice recognition failed${event?.error ? `: ${event.error}` : '.'}`
      const fullError = desktopVoiceErrorRef.current
        ? `${browserError} Windows capture also failed: ${desktopVoiceErrorRef.current}`
        : browserError
      setAICommandState({
        listening: false,
        processing: false,
        response: fullError,
      })
    }

    recognition.onresult = (event) => {
      if (!listeningRef.current) return
      const result = event.results?.[event.resultIndex] || event.results?.[0]
      const alternative = result?.[0]
      const transcript = String(alternative?.transcript || '').trim()
      const confidence = Number.isFinite(alternative?.confidence) ? alternative.confidence : null
      if (transcript) {
        recognition.stop()
        console.info('[VAULT voice] browser recognition complete', { engine: 'Web Speech', confidence, latencyMs: voiceStartedAtRef.current ? Date.now() - voiceStartedAtRef.current : null, transcriptLength: transcript.length })
        execute(transcript, true, { engine: 'Web Speech', confidence })
      } else {
        console.warn('[VAULT voice] browser recognition returned no transcript', { engine: 'Web Speech' })
        setAICommandState({ listening: false, processing: false, response: 'No clear speech was detected. Please try again.' })
      }
    }

    recognitionRef.current = recognition
    return () => recognition.abort()
  }, [voiceSupported])

  async function execute(raw, fromVoice = false, voiceMeta = {}) {
    const confidence = Number.isFinite(voiceMeta.confidence) ? voiceMeta.confidence : null
    const voiceDiagnostics = fromVoice ? {
      engine: voiceMeta.engine || 'Unknown',
      confidence,
      culture: voiceMeta.culture || null,
      latencyMs: voiceMeta.latencyMs ?? null,
      capturedAt: Date.now(),
    } : undefined

    if (fromVoice && confidence !== null && confidence > 0 && confidence < 0.4) {
      const response = `I heard “${raw}”, but the recognition confidence was low. Please repeat it.`
      setAICommandState({ listening: false, processing: false, lastCommand: raw, voiceDiagnostics, response })
      rememberCommand(raw, { type: 'uncertain-transcript', success: false, confidence })
      addNotification({ type: 'warning', message: 'Speech was unclear. Please repeat the command.' })
      speak(response)
      return
    }

    const command = parseVoiceCommand(raw, { apps, games, recentLaunches }, { strict: fromVoice })
    setAICommandState({ listening: false, processing: true, lastCommand: raw, voiceDiagnostics, response: command.response || 'Working.' })

    let result = { success: true }
    try {
      switch (command.type) {
        case 'wake':
          result = { success: true, type: 'wake' }
          break
        case 'clarify':
          result = { success: true, type: 'clarify' }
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
          result = { success: true }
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
          result = { success: true }
          break
        case 'startup':
          result = isElectron
            ? await window.arcadeOS.ai.setStartup(command.enabled)
            : { success: false, error: 'Startup control requires Electron.' }
          break
        case 'navigate':
          setActivePage(command.page)
          result = { success: true }
          break
        default:
          result = { success: false, error: 'Command not understood.' }
      }
    } catch (err) {
      result = { success: false, error: err.message }
    }

    const response = result.success
      ? (command.type === 'wake' || command.type === 'clarify' ? command.response : 'Done.')
      : result.error
    setAICommandState({ processing: false, response })
    rememberCommand(raw, { type: command.type, success: result.success })
    addNotification({ type: result.success ? 'info' : 'warning', message: result.success ? command.response || 'Done.' : result.error })
    if (fromVoice) speak(response)
    setText('')
    setOpen(false)
  }

  function startVoice() {
    if (listeningRef.current) {
      voiceRequestRef.current += 1
      listeningRef.current = false
      recognitionRef.current?.abort()
      if (hasElectronVoice) window.arcadeOS.ai.cancelListen?.().catch(() => {})
      setAICommandState({ listening: false, processing: false, response: 'Listening cancelled.' })
      return
    }
    setOpen(false)
    const requestId = ++voiceRequestRef.current
    desktopVoiceErrorRef.current = ''
    if (hasElectronVoice) {
      listeningRef.current = true
      setAICommandState({ listening: true, response: 'Listening.' })
      window.arcadeOS.ai.listenOnce().then(result => {
        if (requestId !== voiceRequestRef.current) return
        listeningRef.current = false
        if (result?.success && result.transcript) {
          setAICommandState({ listening: false })
          execute(result.transcript, true, result)
          return
        }
        const error = result?.error || 'No speech detected. Try again.'
        if (recognitionRef.current) {
          desktopVoiceErrorRef.current = error
          setAICommandState({ listening: false, response: `${error} Trying the browser microphone…` })
          startBrowserRecognition()
        } else {
          setAICommandState({ listening: false, processing: false, response: error })
        }
      }).catch(error => {
        if (requestId !== voiceRequestRef.current) return
        listeningRef.current = false
        if (recognitionRef.current) {
          desktopVoiceErrorRef.current = error?.message || 'Desktop voice capture failed.'
          setAICommandState({ listening: false, response: 'Desktop voice capture failed. Trying the browser microphone…' })
          startBrowserRecognition()
        } else {
          setAICommandState({ listening: false, processing: false, response: error?.message || 'Desktop voice capture failed.' })
        }
      })
      return
    }

    startBrowserRecognition()
  }

  function startBrowserRecognition() {
    if (!recognitionRef.current || listeningRef.current) return
    try {
      voiceStartedAtRef.current = Date.now()
      listeningRef.current = true
      setAICommandState({ listening: true, response: 'Listening.' })
      recognitionRef.current.start()
    } catch (error) {
      listeningRef.current = false
      setAICommandState({ listening: false, processing: false, response: error?.message || 'Could not start voice recognition.' })
    }
  }

  return (
    <>
      <div className={`ambient-ai-edge ${aiCommandState.listening ? 'is-listening' : ''}`} />
      <div className={`ambient-command-pill ${aiCommandState.listening ? 'is-listening' : ''}`}>
        <button className="ambient-icon-btn" onClick={() => setOpen(true)} title="Command">
          <Sparkles size={13} />
        </button>
        <div className="ambient-status">
          <span>VAULT</span>
          <small>{aiCommandState.listening ? 'Listening' : aiCommandState.processing ? 'Working' : aiCommandState.response}</small>
        </div>
        <button className="ambient-icon-btn" onClick={startVoice} disabled={!voiceAvailable} title={!voiceAvailable ? 'Voice unavailable' : aiCommandState.listening ? 'Stop listening' : 'Push to talk'} aria-label={aiCommandState.listening ? 'Stop listening' : 'Start voice input'}>
          <Mic size={13} />
        </button>
        <div className="ambient-wave" aria-hidden="true">
          <i /><i /><i />
        </div>
      </div>

      {open && (
        <div className="command-overlay" onMouseDown={e => e.target === e.currentTarget && setOpen(false)}>
          <div className="command-panel">
            <div className="command-input-row">
              <Search size={15} />
              <input
                autoFocus
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') execute(text)
                }}
                placeholder='Try "hey VAULT open YouTube in Chrome"'
              />
              <button onClick={() => setOpen(false)} title="Close"><X size={14} /></button>
            </div>
            <div className="command-suggestions">
              {suggestions.map((suggestion, index) => (
                <button key={`${suggestion}-${index}`} onClick={() => execute(suggestion)}>
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
