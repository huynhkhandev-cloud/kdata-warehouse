// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../../lib/i18n/index.ts'
import type { DraftColumn } from '../types/source.types.ts'
import { ColumnMapper } from './column-mapper.tsx'

const column: DraftColumn = {
  sourceName: 'Total',
  targetName: 'total',
  typeName: 'text',
  included: true,
  sensitive: false,
}

afterEach(cleanup)

describe('ColumnMapper', () => {
  it('picks a column type from its own menu', async () => {
    await i18n.changeLanguage('en')
    const onChange = vi.fn()
    render(<ColumnMapper columns={[column]} onChange={onChange} />)

    fireEvent.click(screen.getByRole('button', { name: /Total: Text/ }))
    fireEvent.click(screen.getByRole('option', { name: /Decimal/ }))

    expect(onChange).toHaveBeenCalledWith([{ ...column, typeName: 'decimal' }])
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
