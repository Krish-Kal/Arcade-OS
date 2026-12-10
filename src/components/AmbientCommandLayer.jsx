import { useCallback, useEffect } from 'react'
import { Mic, Sparkles } from 'lucide-react'
import { useStore } from '../store/useStore'

export default function AmbientCommandLayer() {
  const setActivePage = useStore(state => state.setActivePage)
  const focusSpotlight = useCallback(() => {
    setActivePage('home')
    window.setTimeout(() => window.dispatchEvent(new Event('arcade:focus-spotlight')), 80)
  }, [setActivePage])

  useEffect(() => {
    const handleKey = event => {
      if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
        event.preventDefault()
        focusSpotlight()
      }
      if (event.key === 'Escape') window.dispatchEvent(new Event('arcade:close-spotlight'))
    }

    window.addEventListener('keydown', handleKey)
    const unsubscribe = window.arcadeOS?.ai?.onQuickCommand?.(focusSpotlight)
    return () => {
      window.removeEventListener('keydown', handleKey)
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [setActivePage])

  return (
    <>
      <div className="ambient-ai-edge" />
      <div className="ambient-command-pill">
        <button className="ambient-icon-btn" onClick={focusSpotlight} title="Open Spotlight" aria-label="Open Spotlight search and VAULT commands">
          <Sparkles size={13} />
        </button>
        <div className="ambient-status">
          <span>VAULT</span>
          <small>Voice unavailable</small>
        </div>
        <button className="ambient-icon-btn" disabled title="Voice unavailable" aria-label="Voice unavailable">
          <Mic size={13} />
        </button>
        <div className="ambient-wave" aria-hidden="true">
          <i /><i /><i />
        </div>
      </div>
    </>
  )
}
