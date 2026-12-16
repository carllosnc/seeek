import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx'
import type { ResumeDraft } from './types'

/**
 * Renders the ResumeDraft as clean, ATS-safe plain text (used for live ATS scoring and clipboard copy).
 */
export function draftToPlainText(draft: ResumeDraft): string {
  const lines: string[] = []

  if (draft.fullName.trim()) lines.push(draft.fullName.trim())
  if (draft.targetTitle.trim()) lines.push(draft.targetTitle.trim())

  const contactParts = [draft.email, draft.phone, draft.location, draft.links]
    .map((p) => p.trim())
    .filter(Boolean)
  if (contactParts.length > 0) lines.push(contactParts.join(' | '))

  if (draft.summary.trim()) {
    lines.push('', 'Resumo Profissional', draft.summary.trim())
  }

  const validExp = draft.experience.filter((e) => e.role.trim() || e.company.trim())
  if (validExp.length > 0) {
    lines.push('', 'Experiência Profissional')
    for (const exp of validExp) {
      const title = [exp.company.trim(), exp.role.trim()].filter(Boolean).join(' | ')
      const header = exp.period.trim() ? `${title} (${exp.period.trim()})` : title
      lines.push(header)
      for (const b of exp.bullets) {
        if (b.trim()) lines.push(`• ${b.trim()}`)
      }
    }
  }

  if (draft.skills.length > 0) {
    lines.push('', 'Habilidades Técnicas', ...draft.skills)
  }

  const validEdu = draft.education.filter((e) => e.degree.trim() || e.institution.trim())
  if (validEdu.length > 0) {
    lines.push('', 'Educação')
    for (const edu of validEdu) {
      const title = [edu.institution.trim(), edu.degree.trim()].filter(Boolean).join(' — ')
      lines.push(edu.period.trim() ? `${title} (${edu.period.trim()})` : title)
    }
  }

  return lines.join('\n')
}

export function buildDocxFileName(fullName: string): string {
  const clean = fullName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
  return clean ? `${clean}-Curriculo.docx` : 'Curriculo-ATS.docx'
}

/**
 * Generates a single-column, ATS-safe DOCX Blob with contact info in the body and standard headings.
 */
export async function exportDraftToDocxBlob(draft: ResumeDraft): Promise<Blob> {
  const children: Paragraph[] = []

  if (draft.fullName.trim()) {
    children.push(
      new Paragraph({
        text: draft.fullName.trim(),
        heading: HeadingLevel.TITLE,
      }),
    )
  }

  if (draft.targetTitle.trim()) {
    children.push(
      new Paragraph({
        children: [new TextRun({ text: draft.targetTitle.trim(), bold: true, size: 24 })],
        spacing: { after: 80 },
      }),
    )
  }

  const contactParts = [draft.email, draft.phone, draft.location, draft.links]
    .map((p) => p.trim())
    .filter(Boolean)
  if (contactParts.length > 0) {
    children.push(
      new Paragraph({
        text: contactParts.join(' | '),
        spacing: { after: 200 },
      }),
    )
  }

  if (draft.summary.trim()) {
    children.push(
      new Paragraph({
        text: 'Resumo Profissional',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 },
      }),
      new Paragraph({
        text: draft.summary.trim(),
        spacing: { after: 160 },
      }),
    )
  }

  const validExp = draft.experience.filter((e) => e.role.trim() || e.company.trim())
  if (validExp.length > 0) {
    children.push(
      new Paragraph({
        text: 'Experiência Profissional',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 },
      }),
    )
    for (const exp of validExp) {
      const header = [exp.role.trim(), exp.company.trim(), exp.period.trim()]
        .filter(Boolean)
        .join(' — ')
      children.push(
        new Paragraph({
          children: [new TextRun({ text: header, bold: true })],
          spacing: { before: 100, after: 40 },
        }),
      )
      for (const b of exp.bullets) {
        if (b.trim()) {
          children.push(
            new Paragraph({
              text: b.trim(),
              bullet: { level: 0 },
            }),
          )
        }
      }
    }
  }

  if (draft.skills.length > 0) {
    children.push(
      new Paragraph({
        text: 'Habilidades',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 },
      }),
      new Paragraph({
        text: draft.skills.join(', '),
        spacing: { after: 160 },
      }),
    )
  }

  const validEdu = draft.education.filter((e) => e.degree.trim() || e.institution.trim())
  if (validEdu.length > 0) {
    children.push(
      new Paragraph({
        text: 'Formação',
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 },
      }),
    )
    for (const edu of validEdu) {
      children.push(
        new Paragraph({
          text: [edu.degree.trim(), edu.institution.trim(), edu.period.trim()]
            .filter(Boolean)
            .join(' — '),
        }),
      )
    }
  }

  const doc = new Document({
    sections: [{ properties: {}, children }],
  })

  return Packer.toBlob(doc)
}
