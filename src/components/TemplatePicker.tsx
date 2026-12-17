import { TEMPLATES, TEMPLATE_IDS } from '../domain/templates'
import type { TemplateId } from '../domain/types'

interface TemplatePickerProps {
  onPick: (templateId: TemplateId) => void
}

export function TemplatePicker({ onPick }: TemplatePickerProps) {
  return (
    <div className="template-grid">
      {TEMPLATE_IDS.map((id) => {
        const template = TEMPLATES[id]
        return (
          <button key={id} type="button" className="template-card" onClick={() => onPick(id)}>
            <span className="template-icon">{template.icon}</span>
            <strong>{template.name}</strong>
            <span>{template.description}</span>
          </button>
        )
      })}
    </div>
  )
}
