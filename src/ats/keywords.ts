import { dedupeTerms } from '../lib/normalize'

const STOP_WORDS = new Set([
  'para',
  'com',
  'que',
  'uma',
  'uns',
  'umas',
  'dos',
  'das',
  'nos',
  'nas',
  'por',
  'pelo',
  'pela',
  'como',
  'mais',
  'sobre',
  'entre',
  'apos',
  'ate',
  'sem',
  'seu',
  'sua',
  'seus',
  'suas',
  'este',
  'esta',
  'esse',
  'essa',
  'isso',
  'aqui',
  'onde',
  'quando',
  'muito',
  'bem',
  'ter',
  'ser',
  'estar',
  'fazer',
  'atuar',
  'atuação',
  'buscamos',
  'procuramos',
  'vaga',
  'vagas',
  'pessoa',
  'profissional',
  'time',
  'equipe',
  'area',
  'empresa',
  'trabalho',
  'modelo',
  'remoto',
  'hibrido',
  'presencial',
  'requisitos',
  'requisito',
  'diferencial',
  'diferenciais',
  'desejavel',
  'obrigatorio',
  'experiencia',
  'conhecimento',
  'conhecimentos',
  'habilidades',
  'competencias',
  'anos',
  'ano',
  'nivel',
  'pleno',
  'senior',
  'junior',
  'the',
  'and',
  'for',
  'with',
  'you',
  'are',
  'our',
  'will',
  'from',
  'that',
  'this',
  'have',
  'has',
  'work',
  'team',
  'role',
  'skills',
  'experience',
  'years',
  'requirements',
  'preferred',
  'about',
])

const MAX_EXTRACTED_JD_TERMS = 20

/**
 * Normalizes text for accent-insensitive ATS matching while keeping tech symbols (#, +, .).
 */
export function normalizeForMatch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[,;:()[\]{}"'!?]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function stripTrailingPunctuation(token: string): string {
  return token.replace(/^[.,;:()[\]{}"']+|[.,;:()[\]{}"']+$/g, '')
}

/**
 * Combines active jobseek search keywords with high-signal terms from an optional job description.
 */
export function extractTargetKeywords(
  searchKeywords: string[],
  jobDescription: string,
): string[] {
  const base = dedupeTerms(searchKeywords)
  if (!jobDescription.trim()) return base

  const rawTokens = jobDescription.split(/\s+/)
  const counts = new Map<string, { display: string; count: number; boosted: boolean }>()

  for (const raw of rawTokens) {
    const cleaned = stripTrailingPunctuation(raw)
    if (cleaned.length < 2) continue

    const folded = normalizeForMatch(cleaned)
    if (!folded || STOP_WORDS.has(folded)) continue
    if (/^\d+$/.test(folded)) continue

    const hasTechSymbol = /[#+./]/.test(cleaned) || /[A-Z].*[A-Z]/.test(cleaned)
    const startsUpper = /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(cleaned)
    const existing = counts.get(folded)

    if (existing) {
      existing.count += 1
      if (hasTechSymbol) existing.boosted = true
    } else {
      counts.set(folded, {
        display: cleaned,
        count: 1,
        boosted: hasTechSymbol || startsUpper,
      })
    }
  }

  const ranked = Array.from(counts.entries())
    .filter(([, meta]) => meta.boosted || meta.count >= 2)
    .sort((a, b) => {
      const scoreA = a[1].count + (a[1].boosted ? 1.5 : 0)
      const scoreB = b[1].count + (b[1].boosted ? 1.5 : 0)
      return scoreB - scoreA
    })
    .slice(0, MAX_EXTRACTED_JD_TERMS)
    .map(([, meta]) => meta.display)

  return dedupeTerms([...base, ...ranked])
}

/**
 * Matches target keywords against resume text with exact token boundaries.
 */
export function matchResumeKeywords(
  resumeText: string,
  targets: string[],
): { matched: string[]; missing: string[] } {
  const normalizedBody = normalizeForMatch(resumeText)
  const matched: string[] = []
  const missing: string[] = []

  for (const target of dedupeTerms(targets)) {
    const normTarget = normalizeForMatch(target)
    if (!normTarget) continue

    const pattern = new RegExp(
      `(?<![a-z0-9_+#.])${escapeRegex(normTarget)}(?![a-z0-9_+#.])`,
    )
    if (pattern.test(normalizedBody)) {
      matched.push(target)
    } else {
      missing.push(target)
    }
  }

  return { matched, missing }
}
