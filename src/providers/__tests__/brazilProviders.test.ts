import { describe, expect, it, vi } from 'vitest'
import type { SearchQuery } from '../types'
import { generateProviderLinks, PROVIDERS_META } from '../brazilProviders'

const baseQuery: SearchQuery = {
  terms: ['React', 'Analista Financeiro'],
  draftTerm: '',
  combineMode: 'or',
  workMode: 'all',
  location: '',
  freshness: 'any',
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

  it('uses unsubmitted draftTerm live without requiring Enter', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      terms: [],
      draftTerm: 'TypeScript',
    })

    expect(results).toHaveLength(PROVIDERS_META.length)
    const linkedin = results.find((r) => r.id === 'linkedin_jobs')!
    expect(new URL(linkedin.links[0].url).searchParams.get('keywords')).toBe(
      'TypeScript',
    )
  })

  it('builds LinkedIn Jobs and LinkedIn Posts URLs with filters', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      workMode: 'remote',
      location: 'São Paulo',
      freshness: '24h',
    })

    const jobs = results.find((r) => r.id === 'linkedin_jobs')!
    const jobsUrl = new URL(jobs.links[0].url)
    expect(jobsUrl.origin + jobsUrl.pathname).toBe('https://www.linkedin.com/jobs/search/')
    expect(jobsUrl.searchParams.get('keywords')).toBe(
      '(React OR "Analista Financeiro")',
    )
    expect(jobsUrl.searchParams.get('geoId')).toBe('106057199')
    expect(jobsUrl.searchParams.get('location')).toBe('São Paulo')
    expect(jobsUrl.searchParams.get('f_WT')).toBe('3')
    expect(jobsUrl.searchParams.get('f_TPR')).toBe('r86400')
    expect(jobs.appliedFilters).toEqual([
      'Palavras-chave',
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
      '("estamos contratando" OR "vaga" OR "vagas") AND (React OR "Analista Financeiro")',
    )
    expect(postsUrl.searchParams.get('sortBy')).toBe('date_posted')
    expect(postsUrl.searchParams.get('datePosted')).toBe('past-24h')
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

  it('handles special symbols and OR/AND mode on Catho', () => {
    const orResults = generateProviderLinks({
      ...baseQuery,
      terms: ['C#', 'C++'],
      combineMode: 'or',
    })
    expect(orResults.find((r) => r.id === 'catho')?.links).toEqual([
      { label: 'C#', url: 'https://www.catho.com.br/vagas/c-sharp/' },
      { label: 'C++', url: 'https://www.catho.com.br/vagas/c-plus-plus/' },
    ])

    const andResults = generateProviderLinks({
      ...baseQuery,
      terms: ['React', 'TypeScript'],
      combineMode: 'and',
    })
    expect(andResults.find((r) => r.id === 'catho')?.links[0].url).toBe(
      'https://www.catho.com.br/vagas/react-typescript/',
    )
  })

  it('builds Indeed Brasil, InfoJobs, and Programathor queries', () => {
    const results = generateProviderLinks({
      ...baseQuery,
      terms: ['Python', 'Django'],
      combineMode: 'and',
      workMode: 'hybrid',
      location: 'Curitiba',
    })

    const indeedUrl = new URL(results.find((r) => r.id === 'indeed_br')!.links[0].url)
    expect(indeedUrl.origin + indeedUrl.pathname).toBe('https://br.indeed.com/jobs')
    expect(indeedUrl.searchParams.get('q')).toBe('(Python AND Django)')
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

    expect(results.find((r) => r.id === 'catho')?.links).toEqual([
      { label: 'Node.js', url: 'https://www.catho.com.br/vagas/nodejs/' },
      { label: 'Estágio', url: 'https://www.catho.com.br/vagas/estagio/' },
    ])
  })

  it('builds GeekHunter URLs with workModality, cityName, and publishedAfter', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-15T12:00:00Z'))
    try {
      const orResults = generateProviderLinks({
        ...baseQuery,
        terms: ['React', 'TypeScript'],
        combineMode: 'or',
        workMode: 'onsite',
        location: 'Florianópolis',
        freshness: '7d',
      })

      const geekOr = orResults.find((r) => r.id === 'geekhunter')!
      expect(geekOr.appliedFilters).toEqual([
        'Palavras-chave',
        'Modalidade',
        'Local',
        'Período',
      ])
      expect(geekOr.links).toEqual([
        {
          label: 'React',
          url: 'https://www.geekhunter.com/pt/vagas?searchTerm=React&workModality=inPerson&cityName=Florian%C3%B3polis&publishedAfter=2026-12-08',
        },
        {
          label: 'TypeScript',
          url: 'https://www.geekhunter.com/pt/vagas?searchTerm=TypeScript&workModality=inPerson&cityName=Florian%C3%B3polis&publishedAfter=2026-12-08',
        },
      ])

      const andResults = generateProviderLinks({
        ...baseQuery,
        terms: ['React', 'Node.js'],
        combineMode: 'and',
        workMode: 'remote',
        freshness: '24h',
      })
      const geekAnd = andResults.find((r) => r.id === 'geekhunter')!
      expect(geekAnd.links).toEqual([
        {
          label: 'React + Node.js',
          url: 'https://www.geekhunter.com/pt/vagas?searchTerm=React+Node.js&workModality=remote&publishedAfter=2026-12-14',
        },
      ])
    } finally {
      vi.useRealTimers()
    }
  })
})
