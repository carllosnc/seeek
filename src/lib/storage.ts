import { PROVIDERS_META } from '../providers/brazilProviders'
import type { ProviderId } from '../providers/types'

const SELECTED_PROVIDERS_KEY = 'jobseek.selectedProviders.v1'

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
