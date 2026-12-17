import { templateOf } from '../lib/templates'
import type { GameList } from '../lib/types'

interface SidebarProps {
  lists: GameList[]
  activeId: string | null
  onSelect: (id: string) => void
}

export function Sidebar({ lists, activeId, onSelect }: SidebarProps) {
  const sorted = [...lists].sort((a, b) => b.createdAt - a.createdAt)
  return (
    <aside className="sidebar">
      <h2 className="sidebar-title">My lists</h2>
      <ul className="list-nav">
        {sorted.length === 0 && <li className="nav-empty">No lists yet</li>}
        {sorted.map((list) => {
          const t = templateOf(list)
          const filled = list.entries.filter((e) => e.title.trim()).length
          const meta = t.slots ? `${filled}/${list.entries.length}` : `${filled} game${filled === 1 ? '' : 's'}`
          return (
            <li key={list.id}>
              <button
                type="button"
                className={`nav-item ${list.id === activeId ? 'active' : ''}`}
                aria-current={list.id === activeId ? 'page' : undefined}
                onClick={() => onSelect(list.id)}
              >
                <span className="nav-icon">{t.icon}</span>
                <span className="nav-text">
                  <span className="nav-title">{list.title || 'Untitled'}</span>
                  <span className="nav-meta">
                    {meta} · {t.name}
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
