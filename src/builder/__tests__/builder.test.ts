import { describe, expect, it } from 'vitest'
import { buildDocxFileName, draftToPlainText } from '../exportResume'
import { parseExtractedToDraft } from '../parseResume'

describe('Resume Builder helpers', () => {
  it('parses extracted resume text into structured ResumeDraft fields', () => {
    const draft = parseExtractedToDraft(
      {
        format: 'pdf',
        fileName: 'cv.pdf',
        fileSize: 1200,
        text: [
          'Carlos Nascimento',
          'carlos@example.com | (11) 99999-8888 | linkedin.com/in/carlos',
          'Resumo Profissional',
          'Desenvolvedor Frontend com foco em React.',
          'Experiência Profissional',
          'Desenvolvedor Frontend - Empresa X - Jan 2022 - Presente',
          '- Desenvolvi interfaces em React e TypeScript',
          'Habilidades',
          'React, TypeScript, CSS, Git',
          'Formação',
          'Ciência da Computação - USP - Jan 2018 - Dez 2021',
        ].join('\n'),
        headerFooterText: '',
        lines: [],
        pageCount: 1,
        wordCount: 50,
        bulletCount: 1,
        tableCount: 0,
        textBoxCount: 0,
        imageCount: 0,
        hasMultiColumnLayout: false,
        fonts: [],
        hasMojibake: false,
      },
      'Desenvolvedor Frontend',
    )

    expect(draft.fullName).toBe('Carlos Nascimento')
    expect(draft.targetTitle).toBe('Desenvolvedor Frontend')
    expect(draft.email).toBe('carlos@example.com')
    expect(draft.skills).toEqual(['React', 'TypeScript', 'CSS', 'Git'])
    expect(draft.experience[0].role).toBe('Desenvolvedor Frontend')
    expect(draft.education[0].degree).toBe('Ciência da Computação')
  })

  it('formats plain text and clean .docx filename', () => {
    const draft = parseExtractedToDraft(
      {
        format: 'docx',
        fileName: 'cv.docx',
        fileSize: 500,
        text: 'Ana Silva\nana@example.com\nHabilidades\nReact, Node.js',
        headerFooterText: '',
        lines: [],
        pageCount: 1,
        wordCount: 8,
        bulletCount: 0,
        tableCount: 0,
        textBoxCount: 0,
        imageCount: 0,
        hasMultiColumnLayout: false,
        fonts: [],
        hasMojibake: false,
      },
      'Engenheira de Software',
    )

    const text = draftToPlainText(draft)
    expect(text).toContain('Ana Silva')
    expect(text).toContain('Engenheira de Software')
    expect(buildDocxFileName('José da Silva')).toBe('Jose-da-Silva-Curriculo.docx')
  })
})
