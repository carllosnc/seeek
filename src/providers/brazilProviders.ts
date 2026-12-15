import {
  buildBooleanQuery,
  formatBooleanTerm,
  mergeActiveTerms,
  toSlug,
} from '../lib/normalize'
import type {
  CombineMode,
  Freshness,
  ProviderCardResult,
  ProviderId,
  ProviderLink,
  ProviderMeta,
  SearchQuery,
  WorkMode,
} from './types'

export const PROVIDERS_META: ReadonlyArray<ProviderMeta> = [
  { id: 'linkedin_jobs', name: 'LinkedIn Vagas', category: 'Vagas' },
  { id: 'linkedin_posts', name: 'LinkedIn Posts', category: 'Posts' },
  { id: 'gupy', name: 'Gupy', category: 'Vagas' },
  { id: 'indeed_br', name: 'Indeed Brasil', category: 'Vagas' },
  { id: 'vagas', name: 'Vagas.com', category: 'Vagas' },
  { id: 'infojobs', name: 'InfoJobs Brasil', category: 'Vagas' },
  { id: 'catho', name: 'Catho', category: 'Vagas' },
  { id: 'programathor', name: 'Programathor', category: 'Tech' },
  { id: 'google_ats', name: 'Greenhouse e Lever (Google)', category: 'Startups' },
]

interface BuildContext {
  terms: string[]
  excludeTerms: string[]
  combineMode: CombineMode
  workMode: WorkMode
  location: string
  freshness: Freshness
  includeHiringPosts: boolean
}

const LINKEDIN_WORK_MODE: Record<Exclude<WorkMode, 'all'>, string> = {
  onsite: '1',
  hybrid: '2',
  remote: '3',
}

const LINKEDIN_JOB_FRESHNESS: Record<Exclude<Freshness, 'any'>, string> = {
  '24h': 'r86400',
  '7d': 'r604800',
  '30d': 'r2592000',
}

const LINKEDIN_POST_FRESHNESS: Record<Exclude<Freshness, 'any'>, string> = {
  '24h': 'past-24h',
  '7d': 'past-week',
  '30d': 'past-month',
}

const GOOGLE_WORK_MODE_QUERY: Record<Exclude<WorkMode, 'all'>, string> = {
  remote: '("Remoto" OR "Remote")',
  hybrid: '("Híbrido" OR "Hybrid")',
  onsite: '("Presencial" OR "On-site")',
}

function withQueryParams(
  baseUrl: string,
  params: Record<string, string | undefined>,
): string {
  const url = new URL(baseUrl)
  for (const [key, value] of Object.entries(params)) {
    if (value) {
      url.searchParams.set(key, value)
    }
  }
  return url.toString()
}

function buildLinkedInKeywords(
  terms: string[],
  excludeTerms: string[],
  mode: CombineMode,
  prefix?: string,
): string {
  const main = buildBooleanQuery(terms, mode)
  const base = prefix ? `${prefix} AND ${main}` : main
  if (excludeTerms.length === 0) return base
  const excluded = buildBooleanQuery(excludeTerms, 'or')
  return `${base} NOT ${excluded}`
}

function buildMinusExclusions(excludeTerms: string[]): string {
  return excludeTerms
    .map((term) => `-${formatBooleanTerm(term)}`)
    .filter((item) => item.length > 1)
    .join(' ')
}

function buildTermLinks(
  terms: string[],
  mode: CombineMode,
  makeUrl: (phrase: string) => string,
  joiner = ' ',
): ProviderLink[] {
  if (mode === 'or' && terms.length > 1) {
    const seenUrls = new Set<string>()
    const links: ProviderLink[] = []
    for (const term of terms) {
      const url = makeUrl(term)
      if (!url || seenUrls.has(url)) continue
      seenUrls.add(url)
      links.push({ label: term, url })
    }
    return links
  }

  const combined = terms.join(joiner)
  const url = makeUrl(combined)
  if (!url) return []

  return [{ label: terms.join(' + '), url }]
}

interface ProviderBuilder {
  isVisible?: (ctx: BuildContext) => boolean
  build: (ctx: BuildContext) => {
    appliedFilters: string[]
    links: ProviderLink[]
  }
}

const PROVIDER_BUILDERS: Record<ProviderId, ProviderBuilder> = {
  linkedin_jobs: {
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave']
      if (ctx.excludeTerms.length > 0) appliedFilters.push('Exclusões')
      if (ctx.workMode !== 'all') appliedFilters.push('Modalidade')
      appliedFilters.push('Local')
      if (ctx.freshness !== 'any') appliedFilters.push('Período')

      const url = withQueryParams('https://www.linkedin.com/jobs/search/', {
        keywords: buildLinkedInKeywords(
          ctx.terms,
          ctx.excludeTerms,
          ctx.combineMode,
        ),
        location: ctx.location || 'Brasil',
        f_WT:
          ctx.workMode === 'all' ? undefined : LINKEDIN_WORK_MODE[ctx.workMode],
        f_TPR:
          ctx.freshness === 'any'
            ? undefined
            : LINKEDIN_JOB_FRESHNESS[ctx.freshness],
      })

      return {
        appliedFilters,
        links: [{ label: 'Abrir vagas', url }],
      }
    },
  },

  linkedin_posts: {
    isVisible: (ctx) => ctx.includeHiringPosts,
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave', 'Posts recentes']
      if (ctx.excludeTerms.length > 0) appliedFilters.push('Exclusões')
      if (ctx.freshness !== 'any') appliedFilters.push('Período')

      const url = withQueryParams(
        'https://www.linkedin.com/search/results/content/',
        {
          keywords: buildLinkedInKeywords(
            ctx.terms,
            ctx.excludeTerms,
            ctx.combineMode,
            '("estamos contratando" OR "vaga" OR "hiring")',
          ),
          sortBy: 'date_posted',
          datePosted:
            ctx.freshness === 'any'
              ? undefined
              : LINKEDIN_POST_FRESHNESS[ctx.freshness],
        },
      )

      return {
        appliedFilters,
        links: [{ label: 'Abrir posts', url }],
      }
    },
  },

  gupy: {
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave']
      const remoteSuffix =
        ctx.workMode === 'remote' ? '&workplaceType=remote' : ''
      if (ctx.workMode === 'remote') {
        appliedFilters.push('Modalidade')
      }

      const links = buildTermLinks(
        ctx.terms,
        ctx.combineMode,
        (phrase) =>
          `https://portal.gupy.io/job-search/term=${encodeURIComponent(phrase)}${remoteSuffix}`,
      )

      return { appliedFilters, links }
    },
  },

  indeed_br: {
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave']
      const main = buildBooleanQuery(ctx.terms, ctx.combineMode)
      const exclusions = buildMinusExclusions(ctx.excludeTerms)
      if (exclusions) appliedFilters.push('Exclusões')
      if (ctx.location) appliedFilters.push('Local')

      const q = exclusions ? `${main} ${exclusions}` : main
      const url = withQueryParams('https://br.indeed.com/jobs', {
        q,
        l: ctx.location || undefined,
      })

      return {
        appliedFilters,
        links: [{ label: 'Abrir vagas', url }],
      }
    },
  },

  vagas: {
    build: (ctx) => {
      const links = buildTermLinks(ctx.terms, ctx.combineMode, (phrase) => {
        const slug = toSlug(phrase)
        return slug ? `https://www.vagas.com.br/vagas-de-${slug}` : ''
      })

      return {
        appliedFilters: ['Palavras-chave'],
        links,
      }
    },
  },

  infojobs: {
    build: (ctx) => {
      const links = buildTermLinks(ctx.terms, ctx.combineMode, (phrase) =>
        withQueryParams('https://www.infojobs.com.br/empregos.aspx', {
          palabra: phrase,
        }),
      )

      return {
        appliedFilters: ['Palavras-chave'],
        links,
      }
    },
  },

  catho: {
    build: (ctx) => {
      const links = buildTermLinks(ctx.terms, ctx.combineMode, (phrase) => {
        const slug = toSlug(phrase)
        return slug ? `https://www.catho.com.br/vagas/${slug}/` : ''
      })

      return {
        appliedFilters: ['Palavras-chave'],
        links,
      }
    },
  },

  programathor: {
    build: (ctx) => {
      const links = buildTermLinks(ctx.terms, ctx.combineMode, (phrase) =>
        withQueryParams('https://programathor.com.br/jobs', {
          q: phrase,
        }),
      )

      return {
        appliedFilters: ['Palavras-chave'],
        links,
      }
    },
  },

  google_ats: {
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave', 'Local']
      const parts = [
        '(site:boards.greenhouse.io OR site:jobs.lever.co)',
        buildBooleanQuery(ctx.terms, ctx.combineMode),
        ctx.location ? formatBooleanTerm(ctx.location) : '(Brasil OR Brazil)',
      ]

      if (ctx.workMode !== 'all') {
        appliedFilters.push('Modalidade')
        parts.push(GOOGLE_WORK_MODE_QUERY[ctx.workMode])
      }

      const exclusions = buildMinusExclusions(ctx.excludeTerms)
      if (exclusions) {
        appliedFilters.push('Exclusões')
        parts.push(exclusions)
      }

      const url = withQueryParams('https://www.google.com/search', {
        q: parts.join(' '),
      })

      return {
        appliedFilters,
        links: [{ label: 'Buscar no Google', url }],
      }
    },
  },
}

/**
 * Generates tailored search links for all enabled Brazilian job providers.
 */
export function generateProviderLinks(
  query: SearchQuery,
  enabledIds?: ProviderId[],
): ProviderCardResult[] {
  const terms = mergeActiveTerms(query.terms, query.draftTerm)
  if (terms.length === 0) return []

  const excludeTerms = mergeActiveTerms(query.excludeTerms, query.draftExclude)
  const ctx: BuildContext = {
    terms,
    excludeTerms,
    combineMode: query.combineMode,
    workMode: query.workMode,
    location: query.location.trim(),
    freshness: query.freshness,
    includeHiringPosts: query.includeHiringPosts,
  }

  const allowed = enabledIds ? new Set(enabledIds) : null
  const results: ProviderCardResult[] = []

  for (const meta of PROVIDERS_META) {
    if (allowed && !allowed.has(meta.id)) continue

    const builder = PROVIDER_BUILDERS[meta.id]
    if (builder.isVisible && !builder.isVisible(ctx)) continue

    const built = builder.build(ctx)
    if (built.links.length === 0) continue

    results.push({
      id: meta.id,
      name: meta.name,
      category: meta.category,
      appliedFilters: built.appliedFilters,
      links: built.links,
    })
  }

  return results
}
