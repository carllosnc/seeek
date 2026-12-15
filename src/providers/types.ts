export type WorkMode = 'all' | 'remote' | 'hybrid' | 'onsite'

export type Freshness = 'any' | '24h' | '7d' | '30d'

export type CombineMode = 'or' | 'and'

export type ProviderId =
  | 'linkedin_jobs'
  | 'linkedin_posts'
  | 'gupy'
  | 'indeed_br'
  | 'vagas'
  | 'infojobs'
  | 'catho'
  | 'programathor'
  | 'google_ats'

export type ProviderCategory = 'Vagas' | 'Posts' | 'Tech' | 'Startups'

export interface SearchQuery {
  terms: string[]
  draftTerm?: string
  excludeTerms: string[]
  draftExclude?: string
  combineMode: CombineMode
  workMode: WorkMode
  location: string
  freshness: Freshness
  includeHiringPosts: boolean
}

export interface ProviderLink {
  label: string
  url: string
}

export interface ProviderMeta {
  id: ProviderId
  name: string
  category: ProviderCategory
}

export interface ProviderCardResult {
  id: ProviderId
  name: string
  category: ProviderCategory
  appliedFilters: string[]
  links: ProviderLink[]
}
