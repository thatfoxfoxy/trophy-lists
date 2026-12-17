interface SelectFieldProps<T extends string> {
  label: string
  value: T
  /** Option values mapped to their labels, e.g. the `THEMES` registry. */
  options: Record<T, { label: string }>
  onChange: (value: T) => void
}

/** A labelled `<select>` over a registry, typed so only valid values come back. */
export function SelectField<T extends string>({ label, value, options, onChange }: SelectFieldProps<T>) {
  const entries = Object.entries(options) as [T, { label: string }][]
  return (
    <label className="field compact">
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)}>
        {entries.map(([id, option]) => (
          <option key={id} value={id}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
