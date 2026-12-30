import { useId, type InputHTMLAttributes } from 'react'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  readonly label: string
  readonly hint?: string
  readonly error?: string
}

export function TextField({ label, hint, error, id, ...rest }: TextFieldProps) {
  const auto = useId()
  const fieldId = id ?? auto
  return (
    <div>
      <label htmlFor={fieldId} className="d-label">
        {label}
      </label>
      <input id={fieldId} className="d-input" aria-invalid={error !== undefined} {...rest} />
      {hint === undefined ? null : <span className="d-muted mt-1 block text-[11px]">{hint}</span>}
      {error === undefined ? null : (
        <span role="alert" className="mt-1 block text-[11px]" style={{ color: 'var(--d-danger)' }}>
          {error}
        </span>
      )}
    </div>
  )
}
