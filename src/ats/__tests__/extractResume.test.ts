import { describe, expect, it } from 'vitest'
import { MAX_RESUME_BYTES, validateResumeFile } from '../extractResume'

describe('validateResumeFile', () => {
  it('accepts .pdf and .docx files within the size limit', () => {
    const pdf = new File([new Uint8Array(100)], 'Curriculo.PDF', {
      type: 'application/pdf',
    })
    const docx = new File([new Uint8Array(100)], 'curriculo.docx', {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    })

    expect(validateResumeFile(pdf)).toEqual({ ok: true, format: 'pdf' })
    expect(validateResumeFile(docx)).toEqual({ ok: true, format: 'docx' })
  })

  it('rejects unsupported file formats such as .txt, .png, and .doc', () => {
    const txt = new File(['hello'], 'resume.txt', { type: 'text/plain' })
    const png = new File([new Uint8Array(10)], 'resume.png', { type: 'image/png' })
    const doc = new File([new Uint8Array(10)], 'resume.doc', {
      type: 'application/msword',
    })

    expect(validateResumeFile(txt).ok).toBe(false)
    expect(validateResumeFile(png).ok).toBe(false)
    expect(validateResumeFile(doc).ok).toBe(false)
  })

  it('rejects empty files and files larger than 5 MB', () => {
    const empty = new File([], 'empty.pdf', { type: 'application/pdf' })
    const huge = new File([new Uint8Array(MAX_RESUME_BYTES + 1)], 'huge.pdf', {
      type: 'application/pdf',
    })

    expect(validateResumeFile(empty).ok).toBe(false)
    expect(validateResumeFile(huge).ok).toBe(false)
  })
})
