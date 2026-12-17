import { progressLabel } from '../domain/list'
import { templateOf } from '../domain/templates'
import type { GameList } from '../domain/types'
import { useAppCommands, useAppState } from '../state/store'
import { classNames } from '../utils/class-names'

const newestFirst = (a: GameList, b: GameList) => b.createdAt - a.createdAt

export function Sidebar() {
  const { lists, activeId } = useAppState()
  const { selectList } = useAppCommands()
  const sorted = [...lists].sort(newestFirst)

  return (
    <aside className="sidebar">
      <h2 className="sidebar-title">My lists</h2>
      <ul className="list-nav">
        {sorted.length === 0 && <li className="nav-empty">No lists yet</li>}
        {sorted.map((list) => {
          const template = templateOf(list)
          const isActive = list.id === activeId
          return (
            <li key={list.id}>
              <button
                type="button"
                className={classNames('nav-item', isActive && 'active')}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => selectList(list.id)}
              >
                <span className="nav-icon">{template.icon}</span>
                <span className="nav-text">
                  <span className="nav-title">{list.title || 'Untitled'}</span>
                  <span className="nav-meta">
                    {progressLabel(list)} · {template.name}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}
