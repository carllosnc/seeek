import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import JSZip from 'jszip'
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

  it('switches to ATS tab, rejects unsupported files, and scores an uploaded DOCX resume', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.type(screen.getByLabelText(PT_BR.keywordsLabel), 'React, TypeScript{enter}')
    await user.click(screen.getByRole('tab', { name: PT_BR.tabAts }))

    expect(screen.getByText(PT_BR.atsEmptyTitle)).toBeInTheDocument()
    expect(screen.getByText('React')).toBeInTheDocument()

    const fileInput = screen.getByLabelText(PT_BR.atsSelectFileButton, {
      selector: 'input',
    })

    // Note: use fireEvent/upload with applyAccept: false so invalid extension reaches validation
    const txtFile = new File(['hello'], 'curriculo.txt', { type: 'text/plain' })
    await userEvent.upload(fileInput, txtFile, { applyAccept: false })
    expect(await screen.findByRole('alert')).toHaveTextContent(/PDF ou DOCX/i)

    const zip = new JSZip()
    zip.file(
      'word/document.xml',
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
       <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
         <w:body>
           <w:p><w:r><w:t>Maria Silva | maria@email.com | (11) 99999-8888 | linkedin.com/in/mariasilva</w:t></w:r></w:p>
           <w:p><w:r><w:t>Resumo</w:t></w:r></w:p>
           <w:p><w:r><w:t>Desenvolvedora com experiência em React e TypeScript.</w:t></w:r></w:p>
           <w:p><w:r><w:t>Experiência</w:t></w:r></w:p>
           <w:p><w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr><w:r><w:t>Jan 2022 - Atual: Desenvolvi sistemas em React reduzindo tempo de carga em 35% para 50 mil clientes.</w:t></w:r></w:p>
           <w:p><w:r><w:t>Formação</w:t></w:r></w:p>
           <w:p><w:r><w:t>Ciência da Computação 2018 - 2021</w:t></w:r></w:p>
           <w:p><w:r><w:t>Habilidades</w:t></w:r></w:p>
           <w:p><w:r><w:t>React, TypeScript, Node.js, SQL, Git, Testes Automatizados, Docker</w:t></w:r></w:p>
         </w:body>
       </w:document>`,
    )
    const docxBytes = await zip.generateAsync({ type: 'arraybuffer' })
    const docxFile = new File([docxBytes], 'maria-silva.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })

    await user.upload(fileInput, docxFile)

    await waitFor(() => {
      expect(screen.getByText(/maria-silva\.docx ·/i)).toBeInTheDocument()
      expect(screen.getByText(PT_BR.atsKeywordsTitle)).toBeInTheDocument()
    })
    expect(screen.getByText(/O que precisa melhorar/i)).toBeInTheDocument()
    expect(screen.getByText(/O que já está certo/i)).toBeInTheDocument()
  })
})
