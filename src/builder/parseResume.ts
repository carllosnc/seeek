import { normalizeForMatch } from '../ats/keywords'
import type { ExtractedResume } from '../ats/types'
import { createEmptyDraft, type EducationEntry, type ExperienceEntry, type ResumeDraft } from './types'

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2}\)?[\s.-]?)?\d{4,5}[-\s.]\d{4}/
const URL_RE = /(?:https?:\/\/[^\s|,;)]+|(?:www\.)?(?:linkedin\.com|github\.com|gitlab\.com|behance\.net)\/[^\s|,;)]+)/gi

const SECTION_HEADINGS: Array<{ key: 'summary' | 'experience' | 'education' | 'skills'; re: RegExp }> = [
  {
    key: 'summary',
    re: /^(?:resumo|resumo profissional|sobre|perfil|objetivo|summary|professional summary|profile|about):?$/,
  },
  {
    key: 'experience',
    re: /^(?:experiencia|experiencia profissional|historico profissional|experiencias|experience|work experience|employment):?$/,
  },
  {
    key: 'education',
    re: /^(?:formacao|formacao academica|educacao|escolaridade|education|academic):?$/,
  },
  {
    key: 'skills',
    re: /^(?:habilidades|habilidades tecnicas|competencias|competencias tecnicas|conhecimentos|tecnologias|skills|technical skills|core competencies):?$/,
  },
]

function detectSection(line: string): 'summary' | 'experience' | 'education' | 'skills' | null {
  const norm = normalizeForMatch(line)
  if (norm.length > 40) return null
  for (const item of SECTION_HEADINGS) {
    if (item.re.test(norm)) return item.key
  }
  return null
}

function parseExperienceLines(lines: string[]): ExperienceEntry[] {
  if (lines.length === 0) {
    return [{ id: 'exp-1', role: '', company: '', period: '', bullets: [''] }]
  }

  const entries: ExperienceEntry[] = []
  let current: ExperienceEntry | null = null

  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue

    const isBullet = /^[•\-*▪]\s+/.test(line)
    if (isBullet && current) {
      current.bullets.push(`• ${line.replace(/^[•\-*▪]\s+/, '').trim()}`)
      continue
    }

    const hasDate = /\b(?:19|20)\d{2}\b|atual|presente|present/i.test(line)
    if (!current || (hasDate && (current.bullets.length > 0 || current.company))) {
      const periodMatch = line.match(/\(([^)]*(?:(?:19|20)\d{2}|atual|presente|present)[^)]*)\)\s*$/i)
      const period = periodMatch ? periodMatch[1].trim() : ''
      const headerWithoutPeriod = periodMatch ? line.slice(0, periodMatch.index).trim() : line
      const parts = headerWithoutPeriod.split(/\s*[|—–]\s*|\s+-\s+/).filter(Boolean)
      const isPipeFormat = headerWithoutPeriod.includes('|')
      current = {
        id: `exp-${entries.length + 1}`,
        company: isPipeFormat ? (parts[0] ?? '') : (parts[1] ?? ''),
        role: isPipeFormat ? (parts[1] ?? headerWithoutPeriod) : (parts[0] ?? headerWithoutPeriod),
        period: period || parts.slice(2).join(' - '),
        bullets: [],
      }
      entries.push(current)
    } else if (!current.company && !isBullet) {
      current.company = line
    } else if (current.bullets.length > 0) {
      const prev = current.bullets[current.bullets.length - 1].trim()
      if (/[.!?]$/.test(prev) && /^[A-ZÀ-Ý]/.test(line)) {
        current.bullets.push(line)
      } else {
        current.bullets[current.bullets.length - 1] = `${prev} ${line}`.trim()
      }
    } else {
      current.bullets.push(line)
    }
  }

  return entries.map((entry) => ({
    ...entry,
    bullets: entry.bullets.length > 0 ? entry.bullets : [''],
  }))
}

function parseEducationLines(lines: string[]): EducationEntry[] {
  if (lines.length === 0) {
    return [{ id: 'edu-1', degree: '', institution: '', period: '' }]
  }

  const entries: EducationEntry[] = []
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim()
    if (!line) continue
    const hasDate = /\b(?:19|20)\d{2}\b|atual|presente|present/i.test(line)
    const nextLine = lines[i + 1]?.trim() ?? ''
    const nextHasDate = /\b(?:19|20)\d{2}\b|atual|presente|present/i.test(nextLine)

    if (!hasDate && nextLine && nextHasDate) {
      const periodMatch = nextLine.match(/\(([^)]*(?:(?:19|20)\d{2}|atual|presente|present)[^)]*)\)\s*$/i)
      const period = periodMatch ? periodMatch[1].trim() : ''
      const degree = periodMatch ? nextLine.slice(0, periodMatch.index).trim() : nextLine
      entries.push({
        id: `edu-${entries.length + 1}`,
        institution: line,
        degree,
        period,
      })
      i += 1
      continue
    }

    const periodMatch = line.match(/\(([^)]*(?:(?:19|20)\d{2}|atual|presente|present)[^)]*)\)\s*$/i)
    const period = periodMatch ? periodMatch[1].trim() : ''
    const headerWithoutPeriod = periodMatch ? line.slice(0, periodMatch.index).trim() : line
    const parts = headerWithoutPeriod.split(/\s*[|—–]\s*|\s+-\s+/).filter(Boolean)
    entries.push({
      id: `edu-${entries.length + 1}`,
      degree: parts[0] ?? headerWithoutPeriod,
      institution: parts[1] ?? '',
      period: period || parts.slice(2).join(' - '),
    })
  }

  return entries.length > 0
    ? entries
    : [{ id: 'edu-1', degree: '', institution: '', period: '' }]
}

/**
 * Best-effort parser that maps an extracted PDF/DOCX resume into editable ResumeDraft fields.
 */
export function parseExtractedToDraft(
  extracted: ExtractedResume,
  fallbackTargetTitle = '',
): ResumeDraft {
  const draft = createEmptyDraft(fallbackTargetTitle)
  const fullText = [extracted.text, extracted.headerFooterText].filter(Boolean).join('\n')
  const lines = extracted.text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  draft.email = fullText.match(EMAIL_RE)?.[0] ?? ''
  draft.phone = fullText.match(PHONE_RE)?.[0] ?? ''
  const urls = Array.from(new Set(fullText.match(URL_RE) ?? []))
  draft.links = urls.join(' • ')

  const contactLine = lines.find((l) => EMAIL_RE.test(l) || PHONE_RE.test(l))
  if (contactLine) {
    const locPart = contactLine
      .split(/\s*[•|]\s*/)
      .map((p) => p.trim())
      .find((p) => p && !EMAIL_RE.test(p) && !PHONE_RE.test(p) && !URL_RE.test(p))
    if (locPart) draft.location = locPart
  }

  // First non-contact, non-heading line is usually the candidate's full name (sometimes followed by target title)
  const firstCandidateLine = lines.find(
    (l) => !EMAIL_RE.test(l) && !PHONE_RE.test(l) && !detectSection(l) && l.length <= 100,
  )
  if (firstCandidateLine) {
    const splitMatch =
      firstCandidateLine.match(/^(.+?)\s{2,}(.+)$/) ??
      firstCandidateLine.match(/^([A-ZÀ-ÿ][a-zà-ÿ]+(?:\s+(?:da|de|do|dos|das|e|[A-ZÀ-ÿ][a-zà-ÿ]+)){1,5})\s+(.+\|.+)$/)
    if (splitMatch) {
      draft.fullName = splitMatch[1].trim()
      draft.targetTitle = splitMatch[2].trim()
    } else {
      draft.fullName = firstCandidateLine
    }
  }

  const buckets: Record<'summary' | 'experience' | 'education' | 'skills', string[]> = {
    summary: [],
    experience: [],
    education: [],
    skills: [],
  }

  let activeSection: 'summary' | 'experience' | 'education' | 'skills' | null = null
  for (const line of lines) {
    const sec = detectSection(line)
    if (sec) {
      activeSection = sec
      continue
    }
    if (activeSection) {
      buckets[activeSection].push(line)
    }
  }

  if (buckets.summary.length > 0) {
    draft.summary = buckets.summary.join(' ')
  }

  if (buckets.skills.length > 0) {
    const hasCategories = buckets.skills.some((l) => l.includes(':'))
    if (hasCategories) {
      const merged: string[] = []
      for (const line of buckets.skills) {
        if (line.includes(':') || merged.length === 0) {
          merged.push(line)
        } else {
          merged[merged.length - 1] = `${merged[merged.length - 1]} ${line}`.trim()
        }
      }
      draft.skills = merged
    } else {
      const rawSkills = buckets.skills
        .join(', ')
        .split(/[,;|•]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 1 && s.length <= 40)
      draft.skills = Array.from(new Set(rawSkills)).slice(0, 35)
    }
  }

  if (buckets.experience.length > 0) {
    draft.experience = parseExperienceLines(buckets.experience)
  }

  if (buckets.education.length > 0) {
    draft.education = parseEducationLines(buckets.education)
  }

  return draft
}
