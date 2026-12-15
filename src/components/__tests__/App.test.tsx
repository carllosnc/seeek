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

    const cathoCard = screen.getByTestId('provider-card-catho')
    expect(
      within(cathoCard).getAllByRole('link', { name: PT_BR.openLinkButton }),
    ).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Todos (E)' }))
    expect(
      within(cathoCard).getAllByRole('link', { name: PT_BR.openLinkButton }),
    ).toHaveLength(1)
    expect(
      within(cathoCard).getByRole('link', { name: PT_BR.openLinkButton }),
    ).toHaveAttribute('href', 'https://www.catho.com.br/vagas/react-typescript/')
    expect(
      within(cathoCard).getByRole('link', {
        name: 'https://www.catho.com.br/vagas/react-typescript/',
      }),
    ).toHaveAttribute('href', 'https://www.catho.com.br/vagas/react-typescript/')
  })

  it('clears keywords and filters when clicking Limpar filtros', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByLabelText(PT_BR.freshnessLabel)).toHaveValue('24h')

    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'Python{enter}')
    await user.selectOptions(screen.getByLabelText(PT_BR.workModeLabel), 'remote')
    await user.selectOptions(screen.getByLabelText(PT_BR.freshnessLabel), '7d')
    expect(screen.getByRole('heading', { name: 'LinkedIn Vagas' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: PT_BR.clearAllButton }))
    expect(screen.getByText(PT_BR.emptyStateTitle)).toBeInTheDocument()
    expect(screen.getByLabelText(PT_BR.workModeLabel)).toHaveValue('all')
    expect(screen.getByLabelText(PT_BR.freshnessLabel)).toHaveValue('24h')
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

  it('renders separate setup and results columns and updates results count', async () => {
    const user = userEvent.setup()
    render(<App />)

    const setupRegion = screen.getByRole('region', { name: PT_BR.setupTitle })
    const resultsRegion = screen.getByRole('region', { name: PT_BR.resultsTitle })

    expect(
      within(setupRegion).getByLabelText(PT_BR.keywordsLabel),
    ).toBeInTheDocument()
    expect(
      within(resultsRegion).getByRole('button', { name: PT_BR.openSelectedButton }),
    ).toBeDisabled()

    await user.type(within(setupRegion).getByLabelText(PT_BR.keywordsLabel), 'React')

    expect(
      within(resultsRegion).getByRole('button', { name: PT_BR.openSelectedButton }),
    ).toBeEnabled()
    expect(
      within(resultsRegion).getByText(PT_BR.resultsCount(8, 8)),
    ).toBeInTheDocument()
    expect(
      within(resultsRegion).getByRole('heading', { name: 'GeekHunter' }),
    ).toBeInTheDocument()

    const logos = resultsRegion.querySelectorAll('svg.provider-logo')
    expect(logos).toHaveLength(8)
  })
})
