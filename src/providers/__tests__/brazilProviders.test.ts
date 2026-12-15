import { describe, expect, it } from 'vitest'
import type { SearchQuery } from '../types'
import { generateProviderLinks, PROVIDERS_META } from '../brazilProviders'

const baseQuery: SearchQuery = {
  terms: ['React', 'Analista Financeiro'],
  draftTerm: '',
  excludeTerms: [],
  draftExclude: '',
  combineMode: 'or',
  workMode: 'all',
  location: '',
  freshness: 'any',
  includeHiringPosts: true,
}

describe('brazilProviders', () => {
  it('returns empty list when no committed or draft keywords exist', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      terms: [],
      draftTerm: '   ',
    })
    expect(results).toEqual([])
  })

  it('uses unsubmitted draftTerm and draftExclude live without requiring Enter', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      terms: [],
      draftTerm: 'TypeScript',
      draftExclude: 'Estagio',
    })

    expect(results).toHaveLength(PROVIDERS_META.length)
    const linkedin = results.find((r) => r.id === 'linkedin_jobs')!
    expect(new URL(linkedin.links[0].url).searchParams.get('keywords')).toBe(
      'TypeScript NOT Estagio',
    )
  })

  it('builds LinkedIn Jobs and LinkedIn Posts URLs with filters and exclusions', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      excludeTerms: ['Estagio', 'Banco de Talentos'],
      workMode: 'remote',
      location: 'São Paulo',
      freshness: '24h',
      includeHiringPosts: true,
    })

    const jobs = results.find((r) => r.id === 'linkedin_jobs')!
    const jobsUrl = new URL(jobs.links[0].url)
    expect(jobsUrl.origin + jobsUrl.pathname).toBe('https://www.linkedin.com/jobs/search/')
    expect(jobsUrl.searchParams.get('keywords')).toBe(
      '(React OR "Analista Financeiro") NOT (Estagio OR "Banco de Talentos")',
    )
    expect(jobsUrl.searchParams.get('location')).toBe('São Paulo')
    expect(jobsUrl.searchParams.get('f_WT')).toBe('3')
    expect(jobsUrl.searchParams.get('f_TPR')).toBe('r86400')
    expect(jobs.appliedFilters).toEqual([
      'Palavras-chave',
      'Exclusões',
      'Modalidade',
      'Local',
      'Período',
    ])

    const posts = results.find((r) => r.id === 'linkedin_posts')!
    const postsUrl = new URL(posts.links[0].url)
    expect(postsUrl.origin + postsUrl.pathname).toBe(
      'https://www.linkedin.com/search/results/content/',
    )
    expect(postsUrl.searchParams.get('keywords')).toBe(
      '("estamos contratando" OR "vaga" OR "hiring") AND (React OR "Analista Financeiro") NOT (Estagio OR "Banco de Talentos")',
    )
    expect(postsUrl.searchParams.get('sortBy')).toBe('date_posted')
    expect(postsUrl.searchParams.get('datePosted')).toBe('past-24h')
  })

  it('omits LinkedIn Hiring Posts when includeHiringPosts is false', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      includeHiringPosts: false,
    })
    expect(results.some((r) => r.id === 'linkedin_posts')).toBe(false)
  })

  it('builds Gupy URLs with remote flag only for remote mode and handles OR vs AND', () => {
    const orResults = generateProviderLinks({
      ...baseQuery,
      terms: ['React', 'Node.js'],
      workMode: 'remote',
      combineMode: 'or',
    })
    const gupyOr = orResults.find((r) => r.id === 'gupy')!
    expect(gupyOr.links).toEqual([
      {
        label: 'React',
        url: 'https://portal.gupy.io/job-search/term=React&workplaceType=remote',
      },
      {
        label: 'Node.js',
        url: 'https://portal.gupy.io/job-search/term=Node.js&workplaceType=remote',
      },
    ])

    const andResults = generateProviderLinks({
      ...baseQuery,
      terms: ['React', 'Node.js'],
      workMode: 'hybrid',
      combineMode: 'and',
    })
    const gupyAnd = andResults.find((r) => r.id === 'gupy')!
    expect(gupyAnd.links).toEqual([
      {
        label: 'React + Node.js',
        url: 'https://portal.gupy.io/job-search/term=React%20Node.js',
      },
    ])
  })

  it('handles special symbols and OR/AND mode on Vagas.com and Catho', () => {
    const orResults = generateProviderLinks({
      ...baseQuery,
      terms: ['C#', 'C++'],
      combineMode: 'or',
    })
    expect(orResults.find((r) => r.id === 'vagas')?.links).toEqual([
      { label: 'C#', url: 'https://www.vagas.com.br/vagas-de-c-sharp' },
      { label: 'C++', url: 'https://www.vagas.com.br/vagas-de-c-plus-plus' },
    ])
    expect(orResults.find((r) => r.id === 'catho')?.links).toEqual([
      { label: 'C#', url: 'https://www.catho.com.br/vagas/c-sharp/' },
      { label: 'C++', url: 'https://www.catho.com.br/vagas/c-plus-plus/' },
    ])

    const andResults = generateProviderLinks({
      ...baseQuery,
      terms: ['React', 'TypeScript'],
      combineMode: 'and',
    })
    expect(andResults.find((r) => r.id === 'vagas')?.links[0].url).toBe(
      'https://www.vagas.com.br/vagas-de-react-typescript',
    )
    expect(andResults.find((r) => r.id === 'catho')?.links[0].url).toBe(
      'https://www.catho.com.br/vagas/react-typescript/',
    )
  })

  it('builds Indeed Brasil, InfoJobs, Programathor, and dynamic Google Startup ATS queries', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      terms: ['Python', 'Django'],
      excludeTerms: ['Estagio'],
      combineMode: 'and',
      workMode: 'hybrid',
      location: 'Curitiba',
    })

    const indeedUrl = new URL(results.find((r) => r.id === 'indeed_br')!.links[0].url)
    expect(indeedUrl.origin + indeedUrl.pathname).toBe('https://br.indeed.com/jobs')
    expect(indeedUrl.searchParams.get('q')).toBe('(Python AND Django) -Estagio')
    expect(indeedUrl.searchParams.get('l')).toBe('Curitiba')

    const infojobsUrl = new URL(results.find((r) => r.id === 'infojobs')!.links[0].url)
    expect(infojobsUrl.origin + infojobsUrl.pathname).toBe(
      'https://www.infojobs.com.br/empregos.aspx',
    )
    expect(infojobsUrl.searchParams.get('palabra')).toBe('Python Django')

    const programathorUrl = new URL(
      results.find((r) => r.id === 'programathor')!.links[0].url,
    )
    expect(programathorUrl.origin + programathorUrl.pathname).toBe(
      'https://programathor.com.br/jobs',
    )
    expect(programathorUrl.searchParams.get('q')).toBe('Python Django')

    const googleAtsUrl = new URL(
      results.find((r) => r.id === 'google_ats')!.links[0].url,
    )
    const q = googleAtsUrl.searchParams.get('q')
    expect(q).toContain('(site:boards.greenhouse.io OR site:jobs.lever.co)')
    expect(q).toContain('(Python AND Django)')
    expect(q).toContain('Curitiba')
    expect(q).toContain('("Híbrido" OR "Hybrid")')
    expect(q).toContain('-Estagio')
  })

  it('respects enabledIds filter', () => {
    const results = generateProviderLinks(
      { ...baseQuery, terms: ['React'] },
      ['linkedin_jobs', 'gupy'],
    )
    expect(results.map((r) => r.id)).toEqual(['linkedin_jobs', 'gupy'])
  })

  it('deduplicates identical URLs when distinct chips normalize to the same slug', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      terms: ['Node.js', 'nodejs', 'Estágio', 'Estagio'],
      combineMode: 'or',
    })

    expect(results.find((r) => r.id === 'vagas')?.links).toEqual([
      { label: 'Node.js', url: 'https://www.vagas.com.br/vagas-de-nodejs' },
      { label: 'Estágio', url: 'https://www.vagas.com.br/vagas-de-estagio' },
    ])
    expect(results.find((r) => r.id === 'catho')?.links).toEqual([
      { label: 'Node.js', url: 'https://www.catho.com.br/vagas/nodejs/' },
      { label: 'Estágio', url: 'https://www.catho.com.br/vagas/estagio/' },
    ])
  })
})
