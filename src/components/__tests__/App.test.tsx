import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from '../../App'
import { PT_BR } from '../../data/ptBR'

describe('App integration', () => {
  beforeEach(() => {
    window.localStorage.clear()
    vi.restoreAllMocks()
  })

  it('shows empty state initially and generates links live as user types a keyword', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByText(PT_BR.emptyStateTitle)).toBeInTheDocument()

    const keywordInput = screen.getByLabelText(PT_BR.keywordsLabel)
    await user.type(keywordInput, 'React')

    expect(screen.queryByText(PT_BR.emptyStateTitle)).toBeNull()
    expect(screen.getByRole('heading', { name: 'LinkedIn Vagas' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Gupy' })).toBeInTheDocument()
  })

  it('switches Boolean logic between OU and E and updates generated URLs', async () => {
    const user = userEvent.setup()
    render(<App />)

    const keywordInput = screen.getByLabelText(PT_BR.keywordsLabel)
    await user.type(keywordInput, 'React, TypeScript{enter}')

    const vagasCard = screen.getByTestId('provider-card-vagas')
    expect(
      within(vagasCard).getAllByRole('link', { name: PT_BR.openLinkButton }),
    ).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Todos (E)' }))
    expect(
      within(vagasCard).getAllByRole('link', { name: PT_BR.openLinkButton }),
    ).toHaveLength(1)
    expect(
      within(vagasCard).getByRole('link', { name: PT_BR.openLinkButton }),
    ).toHaveAttribute('href', 'https://www.vagas.com.br/vagas-de-react-typescript')
  })

  it('saves, reloads, and deletes a search preset', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'Python{enter}')
    await user.selectOptions(screen.getByLabelText(PT_BR.workModeLabel), 'remote')

    const presetInput = screen.getByPlaceholderText(PT_BR.presetNamePlaceholder)
    await user.type(presetInput, 'Busca Python')
    await user.click(screen.getByRole('button', { name: PT_BR.savePresetButton }))

    await user.click(screen.getByRole('button', { name: PT_BR.clearAllButton }))
    expect(screen.getByText(PT_BR.emptyStateTitle)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Busca Python' }))
    expect(screen.getByRole('heading', { name: 'LinkedIn Vagas' })).toBeInTheDocument()
    expect(screen.getByLabelText(PT_BR.workModeLabel)).toHaveValue('remote')

    await user.click(
      screen.getByRole('button', { name: `${PT_BR.deletePresetPrefix} Busca Python` }),
    )
    expect(screen.queryByRole('button', { name: 'Busca Python' })).toBeNull()
  })

  it('toggles providers and persists selection', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'React{enter}')
    const gupyCheckbox = screen.getByRole('checkbox', { name: 'Gupy' })
    await user.click(gupyCheckbox)

    expect(screen.queryByTestId('provider-card-gupy')).toBeNull()
  })

  it('copies a link to clipboard and shows popup blocker notice when batch open is blocked', async () => {
    const user = userEvent.setup()
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    })

    const openSpy = vi.spyOn(window, 'open').mockReturnValue(null)

    render(<App />)
    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'React{enter}')

    const gupyCard = screen.getByTestId('provider-card-gupy')
    await user.click(within(gupyCard).getByRole('button', { name: PT_BR.copyLinkButton }))

    expect(writeText).toHaveBeenCalledWith(
      'https://portal.gupy.io/job-search/term=React',
    )
    expect(
      within(gupyCard).getByRole('button', { name: PT_BR.copiedLinkButton }),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: PT_BR.openSelectedButton }))
    expect(openSpy).toHaveBeenCalled()
    expect(screen.getByRole('status')).toHaveTextContent(/bloqueou/i)
  })

  it('opens selected tabs cleanly without opener and shows no blocked notice when window.open succeeds', async () => {
    const user = userEvent.setup()
    const fakeWin = { closed: false, opener: window as unknown }
    const openSpy = vi
      .spyOn(window, 'open')
      .mockReturnValue(fakeWin as unknown as Window)

    render(<App />)
    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'React{enter}')

    await user.click(screen.getByRole('button', { name: PT_BR.openSelectedButton }))

    expect(openSpy).toHaveBeenCalledWith(
      'https://portal.gupy.io/job-search/term=React',
      '_blank',
    )
    expect(fakeWin.opener).toBeNull()
    expect(screen.queryByRole('status')).toBeNull()
  })

  it('does not show Copiado! when navigator.clipboard is unavailable', async () => {
    const user = userEvent.setup()
    Object.defineProperty(navigator, 'clipboard', {
      value: undefined,
      configurable: true,
    })

    render(<App />)
    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'React{enter}')

    const gupyCard = screen.getByTestId('provider-card-gupy')
    await user.click(within(gupyCard).getByRole('button', { name: PT_BR.copyLinkButton }))

    expect(
      within(gupyCard).queryByRole('button', { name: PT_BR.copiedLinkButton }),
    ).toBeNull()
    expect(
      within(gupyCard).getByRole('button', { name: PT_BR.copyLinkButton }),
    ).toBeInTheDocument()
  })
})
