import { describe, expect, it } from 'vitest'
import { analyzeResume } from '../analyzeResume'
import type { ExtractedResume } from '../types'

function makeBaseResume(overrides: Partial<ExtractedResume> = {}): ExtractedResume {
  const text = `
Maria Clara Santos
maria.clara@email.com | (11) 98765-4321 | linkedin.com/in/mariaclarasantos | São Paulo, SP

Resumo Profissional
Desenvolvedora Full Stack com 5 anos de experiência em React, TypeScript, Node.js e PostgreSQL.

Experiência Profissional
Engenheira de Software Sênior | TechBrasil | Jan 2022 - Atual
- Desenvolvi arquitetura front-end em React e TypeScript, reduzindo o tempo de carregamento em 42%.
- Liderei squad de 6 pessoas na entrega de APIs REST em Node.js com 99,9% de disponibilidade.
- Otimizei consultas no PostgreSQL e Docker, economizando R$ 18 mil por mês em infraestrutura.

Desenvolvedora Pleno | LojaDigital | Mar 2019 - Dez 2021
- Implementei fluxo de checkout utilizado por 120 mil clientes mensais.
- Automatizei testes com Vitest e CI/CD, aumentando a cobertura de 40% para 91%.

Formação Acadêmica
Bacharelado em Ciência da Computação | USP | 2015 - 2018

Habilidades
React, TypeScript, Node.js, PostgreSQL, Docker, Git, Testes Automatizados, Inglês Avançado
  `.trim()

  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

  return {
    fileName: 'maria-clara-curriculo.pdf',
    fileSize: 95_000,
    format: 'pdf',
    text,
    headerFooterText: '',
    lines,
    pageCount: 1,
    wordCount: text.split(/\s+/).length,
    bulletCount: 5,
    tableCount: 0,
    textBoxCount: 0,
    imageCount: 0,
    hasMultiColumnLayout: false,
    fonts: ['Arial', 'Calibri'],
    hasMojibake: false,
    ...overrides,
  }
}

describe('analyzeResume', () => {
  it('gives an excellent score (>= 85) to a well-structured single-column resume matching target keywords', () => {
    const resume = makeBaseResume()
    const report = analyzeResume(resume, {
      searchKeywords: ['React', 'TypeScript', 'Node.js', 'PostgreSQL'],
      jobDescription: '',
    })

    expect(report.score).toBeGreaterThanOrEqual(85)
    expect(report.tier).toBe('excellent')
    expect(report.categories).toHaveLength(5)
    expect(report.matchedKeywords).toEqual(['React', 'TypeScript', 'Node.js', 'PostgreSQL'])
    expect(report.missingKeywords).toEqual([])
    expect(report.checks.some((c) => c.status === 'fail')).toBe(false)
  })

  it('flags scanned image-only PDFs as critical with 0 text readability points', () => {
    const scanned = makeBaseResume({
      text: '',
      lines: [],
      wordCount: 0,
      bulletCount: 0,
      pageCount: 1,
      imageCount: 1,
    })

    const report = analyzeResume(scanned, { searchKeywords: [], jobDescription: '' })
    const textCheck = report.checks.find((c) => c.id === 'selectable_text')
    expect(textCheck?.status).toBe('fail')
    expect(textCheck?.score).toBe(0)
    expect(report.score).toBeLessThan(50)
    expect(report.tier).toBe('critical')
  })

  it('detects DOCX tables, text boxes, multi-column layout, and contact info trapped in header/footer', () => {
    const messyDocx = makeBaseResume({
      format: 'docx',
      text: `
Maria Clara
Resumo
Experiência em React e TypeScript em Jan 2022 - Atual.
Formação em Computação 2018.
Habilidades: React, TypeScript.
      `.trim(),
      headerFooterText: 'maria.clara@email.com | (11) 98765-4321 | linkedin.com/in/maria',
      tableCount: 2,
      textBoxCount: 1,
      hasMultiColumnLayout: true,
    })

    const report = analyzeResume(messyDocx, {
      searchKeywords: ['React', 'TypeScript'],
      jobDescription: '',
    })

    expect(report.checks.find((c) => c.id === 'single_column')?.status).toBe('fail')
    expect(report.checks.find((c) => c.id === 'no_tables_or_textboxes')?.status).toBe('fail')
    expect(report.checks.find((c) => c.id === 'no_header_footer_trap')?.status).toBe('fail')
  })

  it('flags missing metrics, missing dates, and sensitive Brazilian documents (CPF) or symbol traps', () => {
    const weak = makeBaseResume({
      text: `
João Souza
joao@email.com | 11 99999-8888
CPF: 123.456.789-00

Sobre
Profissional dedicado.

Experiência
Responsável por atendimento ao cliente na Empresa X.
★ Auxiliava na organização de planilhas.
      `.trim(),
      bulletCount: 1,
    })

    const report = analyzeResume(weak, { searchKeywords: [], jobDescription: '' })
    expect(report.checks.find((c) => c.id === 'quantifiable_metrics')?.status).toBe('fail')
    expect(report.checks.find((c) => c.id === 'consistent_dates')?.status).toBe('fail')
    expect(report.checks.find((c) => c.id === 'no_ats_traps')?.status).toBe('fail')
  })

  it('extracts missing keywords from job description and reflects partial match accurately', () => {
    const resume = makeBaseResume()
    const report = analyzeResume(resume, {
      searchKeywords: ['React'],
      jobDescription: 'Requisitos: React, TypeScript, Kubernetes, Terraform, GraphQL.',
    })

    expect(report.hasTargetKeywords).toBe(true)
    expect(report.matchedKeywords).toContain('React')
    expect(report.matchedKeywords).toContain('TypeScript')
    expect(report.missingKeywords).toEqual(
      expect.arrayContaining(['Kubernetes', 'Terraform', 'GraphQL']),
    )
    const kwCheck = report.checks.find((c) => c.id === 'keyword_match')
    expect(kwCheck?.status).toBe('warn')
  })
})
