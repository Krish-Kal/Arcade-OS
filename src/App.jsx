import React, { Suspense, lazy, useEffect, useRef } from 'react'
import { useStore } from './store/useStore'
import TitleBar from './components/TitleBar'
import Sidebar from './components/Sidebar'
import NotificationStack from './components/NotificationStack'
import AmbientCommandLayer from './components/AmbientCommandLayer'
import Home from './pages/Home'

const Games = lazy(() => import('./pages/Games'))
const Apps = lazy(() => import('./pages/Apps'))
const AIHub = lazy(() => import('./pages/AIHub'))
const FileExplorer = lazy(() => import('./pages/FileExplorer/FileExplorer'))
const Settings = lazy(() => import('./pages/Settings'))

const PAGES = {
  home: Home,
  games: Games,
  apps: Apps,
  aihub: AIHub,
  files: FileExplorer,
  settings: Settings
}


export default function App() {
 const activePage = useStore(state => state.activePage)
  const settings = useStore(state => state.settings)
  const setActivePage = useStore(state => state.setActivePage)
  const startupPageApplied = useRef(false)

  useEffect(() => {
    const applyStartupPage = () => {
      if (startupPageApplied.current) return
      startupPageApplied.current = true
      const page = useStore.getState().settings.launchPage
      if (page && page !== 'last') setActivePage(page)
    }
    if (useStore.persist.hasHydrated()) applyStartupPage()
    else return useStore.persist.onFinishHydration(applyStartupPage)
  }, [setActivePage])

  useEffect(() => {
    const focusSearch = () => {
      setActivePage('home')
      window.setTimeout(() => window.dispatchEvent(new Event('arcade:focus-spotlight')), 100)
    }
    const unsubscribe = window.arcadeOS?.window?.onFocusSearch?.(focusSearch)
    if (unsubscribe) return unsubscribe

    const handleKeyDown = event => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        focusSearch()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [setActivePage])

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--wallpaper-dim', String(Math.max(0, Math.min(100, Number(settings.wallpaperDim) || 0)) / 100))
    root.style.setProperty('--glass-strength', String(0.5 + Math.max(0, Math.min(100, Number(settings.glassStrength ?? 50))) / 100))
  }, [settings.wallpaperDim, settings.glassStrength])

  const PageComponent = PAGES[activePage] || Home
  return (
    <div className="app-shell">
      <div className="cinematic-backdrop" aria-hidden="true">
        <div className="ambient ambient-a" />
        <div className="ambient ambient-b" />
        <div className="ambient ambient-c" />
        <div className="depth-grid" />
      </div>

      <TitleBar />

      <div className="workspace-frame">
        <Sidebar />

        <main className="workspace-main">
          <div key={activePage} className="page-surface">
            <Suspense fallback={null}>
              <PageComponent />
            </Suspense>
          </div>
        </main>
      </div>

      <AmbientCommandLayer />
      <NotificationStack />

      {/* If you ever want FPS back, just uncomment */}
      {/* <FPSCounter /> */}
    </div>
  )
}
