import type { ButtonHTMLAttributes } from 'react'

type Tone = 'primary' | 'quiet' | 'danger'

export function Button({
  tone = 'primary',
  className = '',
  type = 'button',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return <button type={type} className={`d-btn d-btn-${tone} ${className}`} {...rest} />
}
