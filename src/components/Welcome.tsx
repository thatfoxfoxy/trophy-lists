import type { TemplateId } from '../domain/types'
import { TemplatePicker } from './TemplatePicker'

interface WelcomeProps {
  onCreate: (templateId: TemplateId) => void
  onImport: () => void
}

export function Welcome({ onCreate, onImport }: WelcomeProps) {
  return (
    <section className="welcome">
      <h1>Turn your gaming history into a poster</h1>
      <p className="lead">
        Pick a list type, add your games and covers, and download a poster to share with your fellow trophy hunters.
      </p>
      <TemplatePicker onPick={onCreate} />
      <p className="hint">
        Already have a PSNP+ gamelist or a backup?{' '}
        <button type="button" className="link" onClick={onImport}>
          Import it
        </button>
        .
      </p>
    </section>
  )
}
