import { useId, type SelectHTMLAttributes } from 'react'

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly label: string
  readonly options: readonly { readonly value: string; readonly label: string }[]
  readonly error?: string
}

export function SelectField({ label, options, error, id, ...rest }: SelectFieldProps) {
  const auto = useId()
  const fieldId = id ?? auto
  return (
    <div>
      <label htmlFor={fieldId} className="d-label">
        {label}
      </label>
      <select id={fieldId} className="d-input" aria-invalid={error !== undefined} {...rest}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error === undefined ? null : (
        <span role="alert" className="mt-1 block text-[11px]" style={{ color: 'var(--d-danger)' }}>
          {error}
        </span>
      )}
    </div>
  )
}
