import {
  buildBooleanQuery,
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
  { id: 'infojobs', name: 'InfoJobs Brasil', category: 'Vagas' },
  { id: 'catho', name: 'Catho', category: 'Vagas' },
  { id: 'programathor', name: 'Programathor', category: 'Tech' },
  { id: 'geekhunter', name: 'GeekHunter', category: 'Tech' },
]

interface BuildContext {
  terms: string[]
  combineMode: CombineMode
  workMode: WorkMode
  location: string
  freshness: Freshness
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

const GEEKHUNTER_WORK_MODE: Record<Exclude<WorkMode, 'all'>, string> = {
  onsite: 'inPerson',
  hybrid: 'hybrid',
  remote: 'remote',
}

const GEEKHUNTER_FRESHNESS_DAYS: Record<Exclude<Freshness, 'any'>, number> = {
  '24h': 1,
  '7d': 7,
  '30d': 30,
}

function daysAgoIsoDate(days: number): string {
  return new Date(Date.now() - days * 86_400_000).toISOString().slice(0, 10)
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
  mode: CombineMode,
  prefix?: string,
): string {
  const main = buildBooleanQuery(terms, mode)
  return prefix ? `${prefix} AND ${main}` : main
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
  build: (ctx: BuildContext) => {
    appliedFilters: string[]
    links: ProviderLink[]
  }
}

const PROVIDER_BUILDERS: Record<ProviderId, ProviderBuilder> = {
  linkedin_jobs: {
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave']
      if (ctx.workMode !== 'all') appliedFilters.push('Modalidade')
      appliedFilters.push('Local')
      if (ctx.freshness !== 'any') appliedFilters.push('Período')

      const url = withQueryParams('https://www.linkedin.com/jobs/search/', {
        keywords: buildLinkedInKeywords(ctx.terms, ctx.combineMode),
        geoId: '106057199',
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
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave', 'Posts recentes']
      if (ctx.freshness !== 'any') appliedFilters.push('Período')

      const url = withQueryParams(
        'https://www.linkedin.com/search/results/content/',
        {
          keywords: buildLinkedInKeywords(
            ctx.terms,
            ctx.combineMode,
            '("estamos contratando" OR "vaga" OR "vagas")',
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
      const q = buildBooleanQuery(ctx.terms, ctx.combineMode)
      if (ctx.location) appliedFilters.push('Local')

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

  geekhunter: {
    build: (ctx) => {
      const appliedFilters = ['Palavras-chave']
      if (ctx.workMode !== 'all') appliedFilters.push('Modalidade')
      if (ctx.location) appliedFilters.push('Local')
      if (ctx.freshness !== 'any') appliedFilters.push('Período')

      const links = buildTermLinks(ctx.terms, ctx.combineMode, (phrase) =>
        withQueryParams('https://www.geekhunter.com/pt/vagas', {
          searchTerm: phrase,
          workModality:
            ctx.workMode === 'all' ? undefined : GEEKHUNTER_WORK_MODE[ctx.workMode],
          cityName: ctx.location || undefined,
          publishedAfter:
            ctx.freshness === 'any'
              ? undefined
              : daysAgoIsoDate(GEEKHUNTER_FRESHNESS_DAYS[ctx.freshness]),
        }),
      )

      return { appliedFilters, links }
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

  const ctx: BuildContext = {
    terms,
    combineMode: query.combineMode,
    workMode: query.workMode,
    location: query.location.trim(),
    freshness: query.freshness,
  }

  const allowed = enabledIds ? new Set(enabledIds) : null
  const results: ProviderCardResult[] = []

  for (const meta of PROVIDERS_META) {
    if (allowed && !allowed.has(meta.id)) continue

    const builder = PROVIDER_BUILDERS[meta.id]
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
