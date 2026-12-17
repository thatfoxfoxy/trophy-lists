import { TEMPLATES, TEMPLATE_IDS } from '../lib/templates'
import type { TemplateId } from '../lib/types'

export function TemplatePicker({ onPick }: { onPick: (id: TemplateId) => void }) {
  return (
    <div className="template-grid">
      {TEMPLATE_IDS.map((id) => {
        const t = TEMPLATES[id]
        return (
          <button key={id} type="button" className="template-card" onClick={() => onPick(id)}>
            <span className="template-icon">{t.icon}</span>
            <strong>{t.name}</strong>
            <span>{t.description}</span>
          </button>
        )
      })}
    </div>
  )
}
