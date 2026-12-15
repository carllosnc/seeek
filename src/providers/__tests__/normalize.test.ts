import { describe, expect, it } from 'vitest'
import {
  buildBooleanQuery,
  dedupeTerms,
  formatBooleanTerm,
  mergeActiveTerms,
  toSlug,
} from '../../lib/normalize'

describe('normalize helpers', () => {
  it('normalizes special tech symbols and Portuguese accents into clean slugs', () => {
    expect(toSlug('C#')).toBe('c-sharp')
    expect(toSlug('C++')).toBe('c-plus-plus')
    expect(toSlug('.NET Core')).toBe('dotnet-core')
    expect(toSlug('Node.js')).toBe('nodejs')
    expect(toSlug('São Paulo / UI/UX')).toBe('sao-paulo-ui-ux')
    expect(toSlug('Analista de Dados')).toBe('analista-de-dados')
    expect(toSlug('  Estágio   Front-End  ')).toBe('estagio-front-end')
  })

  it('quotes multi-word terms and leaves single tokens unquoted in Boolean queries', () => {
    expect(formatBooleanTerm('React')).toBe('React')
    expect(formatBooleanTerm('Analista Financeiro')).toBe('"Analista Financeiro"')
    expect(formatBooleanTerm('  Node.js  ')).toBe('Node.js')
  })

  it('builds OR and AND Boolean queries cleanly', () => {
    expect(buildBooleanQuery(['React', 'Analista Financeiro'], 'or')).toBe(
      '(React OR "Analista Financeiro")',
    )
    expect(buildBooleanQuery(['React', 'TypeScript'], 'and')).toBe(
      '(React AND TypeScript)',
    )
    expect(buildBooleanQuery(['React'], 'or')).toBe('React')
    expect(buildBooleanQuery([], 'or')).toBe('')
  })

  it('deduplicates terms case-insensitively and merges live draft text without duplicates', () => {
    expect(dedupeTerms(['React', 'react', '  TypeScript ', ''])).toEqual([
      'React',
      'TypeScript',
    ])
    expect(mergeActiveTerms(['React'], 'TypeScript')).toEqual([
      'React',
      'TypeScript',
    ])
    expect(mergeActiveTerms(['React'], 'react')).toEqual(['React'])
    expect(mergeActiveTerms(['React'], '   ')).toEqual(['React'])
  })
})
