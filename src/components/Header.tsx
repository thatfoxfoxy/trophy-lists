interface HeaderProps {
  onNewList: () => void
  onImport: () => void
  onSettings: () => void
}

export function Header({ onNewList, onImport, onSettings }: HeaderProps) {
  return (
    <header className="topbar">
      <a className="brand" href="./">
        <span className="brand-mark">🏆</span> Trophy Lists
      </a>
      <nav className="topbar-actions">
        <button type="button" className="btn primary" onClick={onNewList}>
          + New list
        </button>
        <button type="button" className="btn ghost import-btn" onClick={onImport}>
          Import
        </button>
        <button type="button" className="btn ghost icon" title="Settings" aria-label="Settings" onClick={onSettings}>
          ⚙︎
        </button>
      </nav>
    </header>
  )
}
