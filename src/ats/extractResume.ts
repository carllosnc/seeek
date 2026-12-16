import type { ExtractedResume, ResumeFormat } from './types'

export const MAX_RESUME_BYTES = 5 * 1024 * 1024

export type ResumeValidationResult =
  | { ok: true; format: ResumeFormat }
  | { ok: false; error: string }

/**
 * Validates that an uploaded file is a non-empty PDF or DOCX under the 5 MB limit.
 */
export function validateResumeFile(file: File): ResumeValidationResult {
  const lower = file.name.trim().toLowerCase()
  let format: ResumeFormat | null = null

  if (lower.endsWith('.pdf')) format = 'pdf'
  else if (lower.endsWith('.docx')) format = 'docx'

  if (!format) {
    return {
      ok: false,
      error: 'Formato não suportado. Envie apenas um arquivo PDF ou DOCX.',
    }
  }

  if (file.size <= 0) {
    return {
      ok: false,
      error: 'O arquivo selecionado está vazio.',
    }
  }

  if (file.size > MAX_RESUME_BYTES) {
    return {
      ok: false,
      error: 'O arquivo passa de 5 MB. Reduza o tamanho e tente novamente.',
    }
  }

  return { ok: true, format }
}

/**
 * Dynamically loads the appropriate parser and extracts ATS signals from a PDF or DOCX File.
 */
export async function extractResumeFromFile(
  file: File,
): Promise<ExtractedResume> {
  const validation = validateResumeFile(file)
  if (!validation.ok) {
    throw new Error(validation.error)
  }

  const buffer = await file.arrayBuffer()
  if (validation.format === 'docx') {
    const { extractDocxFromBuffer } = await import('./extractDocx')
    return extractDocxFromBuffer(buffer, file.name, file.size)
  }

  const { extractPdfFromBuffer } = await import('./extractPdf')
  return extractPdfFromBuffer(buffer, file.name, file.size)
}
