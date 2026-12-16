import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Copy, Download, FileUp, Plus, Printer, RotateCcw, X } from 'lucide-react'
import { analyzeResume } from '../ats/analyzeResume'
import { extractResumeFromFile } from '../ats/extractResume'
import { buildDocxFileName, draftToPlainText, exportDraftToDocxBlob } from '../builder/exportResume'
import { parseExtractedToDraft } from '../builder/parseResume'
import { createEmptyDraft, type ResumeDraft } from '../builder/types'

const DRAFT_STORAGE_KEY = 'jobseek:resume-draft:v1'

function loadInitialDraft(defaultTitle: string): ResumeDraft {
  try {
    const raw = window.localStorage.getItem(DRAFT_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as ResumeDraft
      if (parsed && typeof parsed === 'object' && Array.isArray(parsed.experience)) {
        return parsed
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return createEmptyDraft(defaultTitle)
}

export interface ResumeBuilderProps {
  searchKeywords: string[]
}

export function ResumeBuilder({ searchKeywords }: ResumeBuilderProps) {
  const defaultTitle = searchKeywords[0] ?? ''
  const [draft, setDraft] = useState<ResumeDraft>(() => loadInitialDraft(defaultTitle))
  const [importError, setImportError] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)
  const [importedName, setImportedName] = useState<string | null>(null)
  const [highlightId, setHighlightId] = useState<string | null>(null)

  useEffect(() => {
    if (!highlightId) return
    const el = document.querySelector(`[data-highlight-id="${highlightId}"]`)
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
    const timer = window.setTimeout(() => setHighlightId(null), 1200)
    return () => window.clearTimeout(timer)
  }, [highlightId])
  const [copied, setCopied] = useState(false)
  const [exporting, setExporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    try {
      window.localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft))
    } catch {
      // Ignore storage write errors
    }
  }, [draft])

  const plainText = useMemo(() => draftToPlainText(draft), [draft])

  const liveReport = useMemo(() => {
    const wordCount = plainText.trim() ? plainText.trim().split(/\s+/).length : 0
    if (wordCount < 10) return null
    return analyzeResume(
      {
        format: 'docx',
        fileName: buildDocxFileName(draft.fullName),
        fileSize: plainText.length,
        text: plainText,
        headerFooterText: '',
        lines: plainText.split('\n'),
        pageCount: 1,
        wordCount,
        bulletCount: (plainText.match(/^- /gm) ?? []).length,
        tableCount: 0,
        textBoxCount: 0,
        imageCount: 0,
        hasMultiColumnLayout: false,
        fonts: [],
        hasMojibake: false,
      },
      {
        searchKeywords: draft.targetTitle ? [draft.targetTitle, ...searchKeywords] : searchKeywords,
        jobDescription: '',
      },
    )
  }, [draft.fullName, draft.targetTitle, plainText, searchKeywords])

  async function handleImportFile(file: File | undefined) {
    if (!file) return
    setImporting(true)
    setImportError(null)
    try {
      const extracted = await extractResumeFromFile(file)
      const parsed = parseExtractedToDraft(extracted, draft.targetTitle || defaultTitle)
      setDraft(parsed)
      setImportedName(file.name)
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Não foi possível ler o arquivo.')
    } finally {
      setImporting(false)
      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  async function handleDownloadDocx() {
    setExporting(true)
    try {
      const blob = await exportDraftToDocxBlob(draft)
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = buildDocxFileName(draft.fullName)
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  async function handleCopyText() {
    try {
      await navigator.clipboard.writeText(plainText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // Ignore clipboard errors
    }
  }

  function handleReset() {
    setDraft(createEmptyDraft(defaultTitle))
    setImportedName(null)
    setImportError(null)
  }

  return (
    <div className="builder-single-column">
      <section className="surface-card search-stack builder-export-card">
        <div>
          <div className="section-header" style={{ marginBottom: '0.25rem' }}>
            <h2 className="section-title">Currículo ATS Editável</h2>
            {liveReport && (
              <span className={`ats-tier-badge tier-${liveReport.tier}`}>
                ATS {liveReport.score}/100 · {liveReport.tierLabel}
              </span>
            )}
          </div>
          <p className="field-hint" style={{ color: 'var(--text-subtle)', margin: 0 }}>
            Clique em qualquer texto da folha abaixo para editar diretamente, ou importe seu PDF/DOCX.
          </p>
        </div>

        <div className="builder-export-row">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only-input"
            aria-label="Importar PDF ou DOCX"
            onChange={(e) => void handleImportFile(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={importing}
            onClick={() => fileInputRef.current?.click()}
          >
            <FileUp size={15} strokeWidth={2} aria-hidden="true" />
            <span>{importing ? 'Lendo arquivo...' : 'Importar PDF/DOCX'}</span>
          </button>
          <button
            type="button"
            className="primary-btn"
            disabled={!plainText.trim()}
            onClick={() => window.print()}
          >
            <Printer size={15} strokeWidth={2} aria-hidden="true" />
            <span>Exportar PDF</span>
          </button>
          <button
            type="button"
            disabled={exporting || !plainText.trim()}
            onClick={() => void handleDownloadDocx()}
          >
            <Download size={15} strokeWidth={2} aria-hidden="true" />
            <span>{exporting ? 'Gerando .docx...' : 'Baixar .docx'}</span>
          </button>
          <button
            type="button"
            disabled={!plainText.trim()}
            onClick={() => void handleCopyText()}
          >
            {copied ? <Check size={15} strokeWidth={2} aria-hidden="true" /> : <Copy size={15} strokeWidth={2} aria-hidden="true" />}
            <span>{copied ? 'Copiado!' : 'Copiar texto'}</span>
          </button>
          <button type="button" className="ghost-btn builder-reset-btn" onClick={handleReset}>
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>Limpar</span>
          </button>
        </div>

        {importedName && <p className="field-hint">Importado: {importedName}</p>}
        {importError && <p className="ats-error-text">{importError}</p>}
      </section>

      <section className="surface-card a4-resume-sheet" aria-label="Folha do currículo">
        <header className="a4-header">
          <div className="a4-title-row">
            <span
              className="a4-name"
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => setDraft({ ...draft, fullName: e.currentTarget.textContent ?? '' })}
            >
              {draft.fullName || 'Seu Nome Completo'}
            </span>
            <span
              className="a4-role"
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => setDraft({ ...draft, targetTitle: e.currentTarget.textContent ?? '' })}
            >
              {draft.targetTitle || 'Título da Vaga'}
            </span>
          </div>
          <div className="a4-contact-line">
            <span
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => setDraft({ ...draft, location: e.currentTarget.textContent ?? '' })}
            >
              {draft.location || 'Cidade/UF'}
            </span>
            <span className="a4-sep">•</span>
            <span
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => setDraft({ ...draft, phone: e.currentTarget.textContent ?? '' })}
            >
              {draft.phone || '(00) 00000-0000'}
            </span>
            <span className="a4-sep">•</span>
            <span
              contentEditable
              suppressContentEditableWarning
              onBlur={(e) => setDraft({ ...draft, email: e.currentTarget.textContent ?? '' })}
            >
              {draft.email || 'seu@email.com'}
            </span>
          </div>
          <div className="a4-links-line">
            {(() => {
              const parts = (draft.links || 'https://seusite.com • https://github.com/seuperfil • https://linkedin.com/in/seuperfil')
                .split(/\s*[•|]\s*/)
                .filter(Boolean)
              const padded = [parts[0] ?? 'https://seusite.com', parts[1] ?? 'https://github.com/seuperfil', parts[2] ?? 'https://linkedin.com/in/seuperfil']
              return padded.map((link, idx) => {
                const href = /^https?:\/\//i.test(link) ? link : `https://${link}`
                return (
                  <span key={idx}>
                    {idx > 0 && <span className="a4-sep"> • </span>}
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      contentEditable
                      suppressContentEditableWarning
                      onClick={(e) => e.preventDefault()}
                      onBlur={(e) => {
                        const next = [...padded]
                        next[idx] = e.currentTarget.textContent?.trim() ?? ''
                        setDraft({ ...draft, links: next.filter(Boolean).join(' • ') })
                      }}
                    >
                      {link}
                    </a>
                  </span>
                )
              })
            })()}
          </div>
        </header>

        <div className="a4-section">
          <h3 className="a4-section-title">RESUMO PROFISSIONAL</h3>
          <p
            className="a4-paragraph"
            contentEditable
            suppressContentEditableWarning
            onBlur={(e) => setDraft({ ...draft, summary: e.currentTarget.textContent ?? '' })}
          >
            {draft.summary || 'Descreva sua experiência, especialidades e principais entregas em 2 a 4 linhas.'}
          </p>
        </div>

        <div className="a4-section">
          <div className="a4-section-header-row">
            <h3 className="a4-section-title">HABILIDADES TÉCNICAS</h3>
            <button
              type="button"
              className="ghost-btn a4-print-hide"
              onClick={() => {
                const next = [...draft.skills, 'Categoria: Item 1, Item 2']
                setDraft({ ...draft, skills: next })
                setHighlightId(`skill-${next.length - 1}`)
              }}
            >
              <Plus size={13} strokeWidth={2} aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>
          {(() => {
            const hasCategories = draft.skills.some((s) => s.includes(':'))
            const rows = hasCategories
              ? draft.skills
              : [
                  draft.skills.length > 0
                    ? `Tecnologias: ${draft.skills.join(', ')}`
                    : 'Front-end Web: React, TypeScript, CSS3, Node.js, Git',
                ]
            return rows.map((row, idx) => {
              const colonIdx = row.indexOf(':')
              const cat = colonIdx >= 0 ? row.slice(0, colonIdx).trim() : 'Habilidades'
              const list = colonIdx >= 0 ? row.slice(colonIdx + 1).trim() : row
              return (
                <p
                  key={idx}
                  data-highlight-id={`skill-${idx}`}
                  className={`a4-paragraph a4-deletable-row${highlightId === `skill-${idx}` ? ' a4-just-created' : ''}`}
                >
                  <span>
                    <strong
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => {
                        const next = [...rows]
                        next[idx] = `${e.currentTarget.textContent?.replace(/:$/, '').trim() ?? cat}: ${list}`
                        setDraft({ ...draft, skills: next })
                      }}
                    >
                      {cat}:
                    </strong>{' '}
                    <span
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => {
                        const next = [...rows]
                        next[idx] = `${cat}: ${e.currentTarget.textContent?.trim() ?? ''}`
                        setDraft({ ...draft, skills: next })
                      }}
                    >
                      {list}
                    </span>
                  </span>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      className="ghost-btn a4-print-hide a4-delete-btn"
                      aria-label="Remover habilidade"
                      onClick={() => setDraft({ ...draft, skills: rows.filter((_, i) => i !== idx) })}
                    >
                      <X size={11} strokeWidth={2.2} aria-hidden="true" />
                    </button>
                  )}
                </p>
              )
            })
          })()}
        </div>

        <div className="a4-section">
          <div className="a4-section-header-row">
            <h3 className="a4-section-title">EXPERIÊNCIA PROFISSIONAL</h3>
            <button
              type="button"
              className="ghost-btn a4-print-hide"
              onClick={() => {
                const newId = `exp-${Date.now()}`
                setDraft({
                  ...draft,
                  experience: [
                    ...draft.experience,
                    { id: newId, role: 'Cargo', company: 'Empresa', period: 'Mês/Ano – Mês/Ano', bullets: ['Desenvolvi funcionalidades com foco em performance.'] },
                  ],
                })
                setHighlightId(`exp-${newId}`)
              }}
            >
              <Plus size={13} strokeWidth={2} aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>
          {draft.experience.map((exp, idx) => (
            <div
              key={exp.id}
              data-highlight-id={`exp-${exp.id}`}
              className={`a4-entry${highlightId === `exp-${exp.id}` ? ' a4-just-created' : ''}`}
            >
              <div className="a4-entry-header">
                <div>
                  <strong
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => {
                      const next = [...draft.experience]
                      next[idx] = { ...exp, company: e.currentTarget.textContent?.trim() ?? '' }
                      setDraft({ ...draft, experience: next })
                    }}
                  >
                    {exp.company || 'Empresa'}
                  </strong>
                  {' | '}
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => {
                      const next = [...draft.experience]
                      next[idx] = { ...exp, role: e.currentTarget.textContent?.trim() ?? '' }
                      setDraft({ ...draft, experience: next })
                    }}
                  >
                    {exp.role || 'Cargo'}
                  </span>
                </div>
                <span
                  className="a4-entry-date"
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => {
                    const next = [...draft.experience]
                    next[idx] = { ...exp, period: (e.currentTarget.textContent ?? '').replace(/[()]/g, '').trim() }
                    setDraft({ ...draft, experience: next })
                  }}
                >
                  {exp.period ? `(${exp.period})` : '(Mês/Ano – Mês/Ano)'}
                </span>
                {draft.experience.length > 1 && (
                  <button
                    type="button"
                    className="ghost-btn a4-print-hide a4-delete-btn"
                    aria-label="Remover experiência"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        experience: draft.experience.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <X size={11} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                )}
              </div>
              <ul className="a4-bullets">
                {(exp.bullets.filter((b) => b.trim()).length > 0
                  ? exp.bullets.filter((b) => b.trim())
                  : ['Desenvolvi funcionalidades com foco em performance e qualidade.']
                ).map((b, bIdx, arr) => (
                  <li
                    key={bIdx}
                    data-highlight-id={`${exp.id}-bullet-${bIdx}`}
                    className={`a4-bullet-row${highlightId === `${exp.id}-bullet-${bIdx}` ? ' a4-just-created' : ''}`}
                  >
                    <span
                      contentEditable
                      suppressContentEditableWarning
                      onBlur={(e) => {
                        const nextExp = [...draft.experience]
                        const nextBullets = [...arr]
                        nextBullets[bIdx] = e.currentTarget.textContent ?? ''
                        nextExp[idx] = { ...exp, bullets: nextBullets }
                        setDraft({ ...draft, experience: nextExp })
                      }}
                    >
                      {b}
                    </span>
                    {arr.length > 1 && (
                      <button
                        type="button"
                        className="ghost-btn a4-print-hide a4-delete-btn"
                        aria-label="Remover tópico"
                        onClick={() => {
                          const nextExp = [...draft.experience]
                          nextExp[idx] = { ...exp, bullets: arr.filter((_, i) => i !== bIdx) }
                          setDraft({ ...draft, experience: nextExp })
                        }}
                      >
                        <X size={11} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="ghost-btn a4-print-hide a4-add-bullet-btn"
                onClick={() => {
                  const nextExp = [...draft.experience]
                  const nextBullets = [...exp.bullets.filter((b) => b.trim()), 'Novo tópico de realização.']
                  nextExp[idx] = {
                    ...exp,
                    bullets: nextBullets,
                  }
                  setDraft({ ...draft, experience: nextExp })
                  setHighlightId(`${exp.id}-bullet-${nextBullets.length - 1}`)
                }}
              >
                <Plus size={12} strokeWidth={2} aria-hidden="true" />
                <span>Adicionar tópico</span>
              </button>
            </div>
          ))}
        </div>

        <div className="a4-section">
          <div className="a4-section-header-row">
            <h3 className="a4-section-title">EDUCAÇÃO</h3>
            <button
              type="button"
              className="ghost-btn a4-print-hide"
              onClick={() => {
                const newId = `edu-${Date.now()}`
                setDraft({
                  ...draft,
                  education: [
                    ...draft.education,
                    { id: newId, degree: 'Curso / Grau', institution: 'Instituição', period: 'Ano – Ano' },
                  ],
                })
                setHighlightId(`edu-${newId}`)
              }}
            >
              <Plus size={13} strokeWidth={2} aria-hidden="true" />
              <span>Adicionar</span>
            </button>
          </div>
          {draft.education.map((edu, idx) => (
            <div
              key={edu.id}
              data-highlight-id={`edu-${edu.id}`}
              className={`a4-entry${highlightId === `edu-${edu.id}` ? ' a4-just-created' : ''}`}
            >
              <div className="a4-entry-header">
                <div>
                  <strong
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => {
                      const next = [...draft.education]
                      next[idx] = { ...edu, institution: e.currentTarget.textContent?.trim() ?? '' }
                      setDraft({ ...draft, education: next })
                    }}
                  >
                    {edu.institution || 'Instituição de Ensino'}
                  </strong>
                  {' — '}
                  <span
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => {
                      const next = [...draft.education]
                      next[idx] = { ...edu, degree: e.currentTarget.textContent?.trim() ?? '' }
                      setDraft({ ...draft, education: next })
                    }}
                  >
                    {edu.degree || 'Curso / Grau'}
                  </span>
                </div>
                <span
                  className="a4-entry-date"
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => {
                    const next = [...draft.education]
                    next[idx] = { ...edu, period: (e.currentTarget.textContent ?? '').replace(/[()]/g, '').trim() }
                    setDraft({ ...draft, education: next })
                  }}
                >
                  {edu.period ? `(${edu.period})` : '(Ano – Ano)'}
                </span>
                {draft.education.length > 1 && (
                  <button
                    type="button"
                    className="ghost-btn a4-print-hide a4-delete-btn"
                    aria-label="Remover formação"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        education: draft.education.filter((_, i) => i !== idx),
                      })
                    }
                  >
                    <X size={11} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
