import { PROVIDERS_META } from '../providers/brazilProviders'
import type { ProviderId, SearchQuery } from '../providers/types'
import { dedupeTerms, mergeActiveTerms } from './normalize'

const SELECTED_PROVIDERS_KEY = 'jobseek.selectedProviders.v1'
const PRESETS_KEY = 'jobseek.presets.v1'

export interface SearchPreset {
  id: string
  name: string
  query: SearchQuery
  createdAt: number
}

const VALID_PROVIDER_IDS = new Set<ProviderId>(
  PROVIDERS_META.map((provider) => provider.id),
)

function defaultProviders(): ProviderId[] {
  return PROVIDERS_META.map((provider) => provider.id)
}

function readJson(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore storage quota or private-mode restrictions safely.
  }
}

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

function isValidSearchQuery(value: unknown): value is SearchQuery {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Record<string, unknown>
  return (
    isStringArray(candidate.terms) &&
    isStringArray(candidate.excludeTerms) &&
    (candidate.draftTerm === undefined || typeof candidate.draftTerm === 'string') &&
    (candidate.draftExclude === undefined ||
      typeof candidate.draftExclude === 'string') &&
    (candidate.combineMode === 'or' || candidate.combineMode === 'and') &&
    (candidate.workMode === 'all' ||
      candidate.workMode === 'remote' ||
      candidate.workMode === 'hybrid' ||
      candidate.workMode === 'onsite') &&
    typeof candidate.location === 'string' &&
    (candidate.freshness === 'any' ||
      candidate.freshness === '24h' ||
      candidate.freshness === '7d' ||
      candidate.freshness === '30d') &&
    typeof candidate.includeHiringPosts === 'boolean'
  )
}

export function loadSelectedProviders(): ProviderId[] {
  const parsed = readJson(SELECTED_PROVIDERS_KEY)
  if (!Array.isArray(parsed)) return defaultProviders()

  const valid = Array.from(
    new Set(
      parsed.filter(
        (item): item is ProviderId =>
          typeof item === 'string' && VALID_PROVIDER_IDS.has(item as ProviderId),
      ),
    ),
  )

  if (parsed.length > 0 && valid.length === 0) {
    return defaultProviders()
  }

  return valid
}

export function saveSelectedProviders(ids: ProviderId[]): void {
  const valid = Array.from(new Set(ids.filter((id) => VALID_PROVIDER_IDS.has(id))))
  writeJson(SELECTED_PROVIDERS_KEY, valid)
}

export function loadPresets(): SearchPreset[] {
  const parsed = readJson(PRESETS_KEY)
  if (!Array.isArray(parsed)) return []

  const valid: SearchPreset[] = []
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue
    const candidate = item as SearchPreset
    if (
      typeof candidate.id !== 'string' ||
      !candidate.id.trim() ||
      typeof candidate.name !== 'string' ||
      !candidate.name.trim() ||
      typeof candidate.createdAt !== 'number' ||
      !Number.isFinite(candidate.createdAt) ||
      !isValidSearchQuery(candidate.query)
    ) {
      continue
    }

    valid.push({
      id: candidate.id,
      name: candidate.name.trim(),
      createdAt: candidate.createdAt,
      query: {
        ...candidate.query,
        terms: dedupeTerms(candidate.query.terms),
        excludeTerms: dedupeTerms(candidate.query.excludeTerms),
      },
    })
  }

  return valid
}

export function savePreset(name: string, query: SearchQuery): SearchPreset[] {
  const cleanedName = name.trim()
  if (!cleanedName) return loadPresets()

  const normalizedQuery: SearchQuery = {
    ...query,
    terms: mergeActiveTerms(query.terms, query.draftTerm),
    draftTerm: '',
    excludeTerms: mergeActiveTerms(query.excludeTerms, query.draftExclude),
    draftExclude: '',
  }

  const nextPreset: SearchPreset = {
    id: createId(),
    name: cleanedName,
    query: normalizedQuery,
    createdAt: Date.now(),
  }

  const nextList = [nextPreset, ...loadPresets()]
  writeJson(PRESETS_KEY, nextList)
  return nextList
}

export function deletePreset(id: string): SearchPreset[] {
  const nextList = loadPresets().filter((preset) => preset.id !== id)
  writeJson(PRESETS_KEY, nextList)
  return nextList
}
