import type { CombineMode } from '../providers/types'

/**
 * Removes blank entries and duplicates case-insensitively while preserving first-seen casing.
 */
export function dedupeTerms(terms: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of terms) {
    const cleaned = raw.trim().replace(/\s+/g, ' ')
    if (!cleaned) continue

    const key = cleaned.toLowerCase()
    if (seen.has(key)) continue

    seen.add(key)
    result.push(cleaned)
  }

  return result
}

/**
 * Merges committed chip terms with unsubmitted input box text so live typing is never dropped.
 */
export function mergeActiveTerms(terms: string[], draft?: string): string[] {
  if (!draft?.trim()) {
    return dedupeTerms(terms)
  }

  const draftParts = draft.split(',')
  return dedupeTerms([...terms, ...draftParts])
}

/**
 * Converts a job term into an ASCII hyphenated URL slug, handling tech symbols before stripping accents.
 */
export function toSlug(term: string): string {
  const normalizedSymbols = term
    .trim()
    .toLowerCase()
    .replace(/c#/g, 'c-sharp')
    .replace(/c\+\+/g, 'c-plus-plus')
    .replace(/\.net/g, 'dotnet')
    .replace(/node\.js/g, 'nodejs')
    .replace(/[\/&]/g, ' ')

  return normalizedSymbols
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Wraps multi-word terms in quotes for Boolean search queries while keeping single tokens clean.
 */
export function formatBooleanTerm(term: string): string {
  const cleaned = term.trim().replace(/\s+/g, ' ').replace(/"/g, '')
  if (!cleaned) return ''
  return /\s/.test(cleaned) ? `"${cleaned}"` : cleaned
}

/**
 * Joins normalized terms into an OR or AND Boolean expression.
 */
export function buildBooleanQuery(terms: string[], mode: CombineMode): string {
  const formatted = dedupeTerms(terms).map(formatBooleanTerm).filter(Boolean)
  if (formatted.length === 0) return ''
  if (formatted.length === 1) return formatted[0]

  const operator = mode === 'and' ? ' AND ' : ' OR '
  return `(${formatted.join(operator)})`
}
