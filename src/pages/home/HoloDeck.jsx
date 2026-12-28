
import React from 'react'
import { useStore } from '../../store/useStore'
import HomeDashboardWidgets from './HomeDashboardWidgets'
import KernelCore from './KernelCore'

const CSS = `
  .holo-orbit {
    display: grid;
    grid-template-columns: 300px minmax(0,1fr) 300px;
    gap: 24px;
    align-items: start;
  }

  .holo-wing {
    display: flex;
    flex-direction: column;
    gap: 24px;
    align-items: stretch;
  }

  .holo-wing > * {
    height: auto;
    min-height: 0;
    align-self: start;
  }

  @media (max-width: 1150px) {
    .holo-orbit {
      grid-template-columns: minmax(0,1fr);
    }

    .holo-orbit > .holo-mid {
      order: -1;
    }
  }
`

export default function HoloDeck({ visibleWidgets, onRemove }) {
  const setActivePage = useStore(state => state.setActivePage)

  const wing = ids => {
    const shown = visibleWidgets.filter(id => ids.includes(id))

    return (
      <div className="holo-wing">
        {shown.length > 0 && (
          <HomeDashboardWidgets
            visibleWidgets={shown}
            onRemove={onRemove}
          />
        )}
      </div>
    )
  }

  return (
    <div className="holo-orbit" style={{ marginBottom: 36 }}>
      <style>{CSS}</style>
      {wing(['tasks', 'quickAccess'])}
      <div className="holo-mid">
        <KernelCore onNavigate={setActivePage} />
      </div>
      {wing(['clock', 'weather'])}
    </div>
  )
}
