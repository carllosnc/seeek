import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { TermChipsInput } from '../TermChipsInput'

function Harness({
  initialTerms = [] as string[],
  onDraftSpy,
}: {
  initialTerms?: string[]
  onDraftSpy?: (draft: string) => void
}) {
  const [terms, setTerms] = useState<string[]>(initialTerms)
  const [draft, setDraft] = useState('')

  return (
    <TermChipsInput
      id="keywords"
      label="Palavras-chave"
      placeholder="Ex.: React"
      terms={terms}
      draft={draft}
      onTermsChange={setTerms}
      onDraftChange={(next) => {
        setDraft(next)
        onDraftSpy?.(next)
      }}
    />
  )
}

describe('TermChipsInput', () => {
  it('commits a multi-word phrase as a single chip on Enter', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const input = screen.getByLabelText('Palavras-chave')
    await user.type(input, 'Analista Financeiro{enter}')

    expect(
      screen.getByRole('button', { name: 'Remover Analista Financeiro' }),
    ).toBeInTheDocument()
    expect(input).toHaveValue('')
  })

  it('splits comma input and pasted comma-separated terms into separate chips', async () => {
    const user = userEvent.setup()
    render(<Harness />)

    const input = screen.getByLabelText('Palavras-chave')
    await user.type(input, 'React,')
    expect(screen.getByRole('button', { name: 'Remover React' })).toBeInTheDocument()

    await user.click(input)
    await user.paste('TypeScript, Node.js, react')

    expect(
      screen.getByRole('button', { name: 'Remover TypeScript' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Remover Node.js' }),
    ).toBeInTheDocument()
    // Case-insensitive duplicate "react" is ignored
    expect(
      screen.getAllByRole('button', { name: /Remover / }),
    ).toHaveLength(3)
  })

  it('ignores blank terms and exposes live draft text before Enter', async () => {
    const user = userEvent.setup()
    const spy = vi.fn()
    render(<Harness onDraftSpy={spy} />)

    const input = screen.getByLabelText('Palavras-chave')
    await user.type(input, '   {enter}')
    expect(screen.queryByRole('button', { name: /Remover / })).toBeNull()

    await user.type(input, 'Python')
    expect(spy).toHaveBeenLastCalledWith('Python')
  })

  it('removes a chip by clicking its button or pressing Backspace when input is empty', async () => {
    const user = userEvent.setup()
    render(<Harness initialTerms={['React', 'TypeScript']} />)

    await user.click(screen.getByRole('button', { name: 'Remover React' }))
    expect(screen.queryByRole('button', { name: 'Remover React' })).toBeNull()

    const input = screen.getByLabelText('Palavras-chave')
    await user.click(input)
    await user.keyboard('{Backspace}')
    expect(screen.queryByRole('button', { name: 'Remover TypeScript' })).toBeNull()
  })
})
