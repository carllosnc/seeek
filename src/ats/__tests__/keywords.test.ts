import { describe, expect, it } from 'vitest'
import {
  extractTargetKeywords,
  matchResumeKeywords,
  normalizeForMatch,
} from '../keywords'

describe('normalizeForMatch', () => {
  it('folds Portuguese accents and preserves tech symbols like C#, C++, and .NET', () => {
    expect(
      normalizeForMatch('Gestão Ágil, C#, C++, .NET e Node.js em São Paulo'),
    ).toBe('gestao agil c# c++ .net e node.js em sao paulo')
  })
})

describe('extractTargetKeywords', () => {
  it('combines search keywords and meaningful terms from a pasted job description without duplicates', () => {
    const jd = `
      Buscamos Pessoa Desenvolvedora React e TypeScript para atuar com APIs REST,
      PostgreSQL, Docker e testes automatizados. Diferencial: AWS e CI/CD.
      Requisitos: React, TypeScript, Node.js, SQL.
    `
    const result = extractTargetKeywords(['React', 'Node.js'], jd)
    expect(result).toContain('React')
    expect(result).toContain('Node.js')
    expect(result.map((k) => k.toLowerCase())).toContain('typescript')
    expect(result.map((k) => k.toLowerCase())).toContain('postgresql')
    expect(result.map((k) => k.toLowerCase())).not.toContain('para')
    expect(result.map((k) => k.toLowerCase())).not.toContain('com')
  })
})

describe('matchResumeKeywords', () => {
  it('matches whole words and symbolic tech names accurately without false substring hits', () => {
    const resumeText =
      'Desenvolvedor C# e .NET Core com experiência em React, PostgreSQL e Gestão de Projetos.'
    const res = matchResumeKeywords(resumeText, [
      'C#',
      '.NET',
      'React',
      'Gestão',
      'Java',
      'Docker',
    ])

    expect(res.matched).toEqual(['C#', '.NET', 'React', 'Gestão'])
    expect(res.missing).toEqual(['Java', 'Docker'])
  })

  it('does not count "Java" when only "JavaScript" appears in the resume', () => {
    const res = matchResumeKeywords('Experiência com JavaScript e HTML.', [
      'Java',
      'JavaScript',
    ])
    expect(res.matched).toEqual(['JavaScript'])
    expect(res.missing).toEqual(['Java'])
  })
})
