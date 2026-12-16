import { useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  FileText,
  FileUp,
  Loader2,
  RotateCcw,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react'
import { analyzeResume } from '../ats/analyzeResume'
import { extractResumeFromFile } from '../ats/extractResume'
import type { AtsCheckItem, ExtractedResume } from '../ats/types'
import { PT_BR } from '../data/ptBR'

interface AtsCheckerProps {
  searchKeywords: string[]
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${Math.round(kb)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

function CheckRow({ item }: { item: AtsCheckItem }) {
  const Icon =
    item.status === 'pass'
      ? CheckCircle2
      : item.status === 'warn'
        ? AlertTriangle
        : XCircle

  return (
    <li className={`ats-check-item status-${item.status}`}>
      <div className="ats-check-top">
        <div className="ats-check-title-row">
          <Icon
            size={16}
            strokeWidth={2}
            absoluteStrokeWidth
            className={`ats-status-icon status-${item.status}`}
            aria-hidden="true"
          />
          <span className="ats-check-title">{item.title}</span>
        </div>
        <span className="ats-check-points">
          {item.maxScore > 0 ? `${item.score}/${item.maxScore} pts` : 'Dica'}
        </span>
      </div>
      <p className="ats-check-detail">{item.detail}</p>
      {item.suggestion && (
        <p className="ats-check-suggestion">
          <strong>Como melhorar:</strong> {item.suggestion}
        </p>
      )}
    </li>
  )
}

export function AtsChecker({ searchKeywords }: AtsCheckerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [extracted, setExtracted] = useState<ExtractedResume | null>(null)
  const [jobDescription, setJobDescription] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const report = useMemo(() => {
    if (!extracted) return null
    return analyzeResume(extracted, { searchKeywords, jobDescription })
  }, [extracted, searchKeywords, jobDescription])

  const improvements = useMemo(
    () =>
      report
        ? report.checks
            .filter((item) => item.status !== 'pass')
            .sort((a, b) => (a.status === 'fail' ? -1 : 1) - (b.status === 'fail' ? -1 : 1))
        : [],
    [report],
  )

  const passed = useMemo(
    () => (report ? report.checks.filter((item) => item.status === 'pass') : []),
    [report],
  )

  async function processFile(file: File | undefined) {
    if (!file) return
    setErrorMessage(null)
    setIsAnalyzing(true)

    try {
      const parsed = await extractResumeFromFile(file)
      setExtracted(parsed)
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Não foi possível analisar o arquivo selecionado.'
      setErrorMessage(message)
      setExtracted(null)
    } finally {
      setIsAnalyzing(false)
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    void processFile(file)
    e.target.value = ''
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files?.[0]
    void processFile(file)
  }

  function handleClear() {
    setExtracted(null)
    setJobDescription('')
    setErrorMessage(null)
  }

  return (
    <div className="two-column-layout">
      <section className="column-stack" aria-label={PT_BR.atsSetupTitle}>
        <section className="surface-card search-stack">
          <div className="section-header">
            <h2 className="section-title">
              <FileUp
                size={16}
                strokeWidth={2}
                absoluteStrokeWidth
                className="section-icon"
                aria-hidden="true"
              />
              <span>{PT_BR.atsSetupTitle}</span>
            </h2>
            {(extracted || jobDescription || errorMessage) && (
              <button type="button" className="has-icon" onClick={handleClear}>
                <RotateCcw
                  size={15}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>{PT_BR.atsClearButton}</span>
              </button>
            )}
          </div>

          <div
            className={`ats-dropzone ${isDragging ? 'dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              id="ats-resume-input"
              aria-label={PT_BR.atsSelectFileButton}
              className="sr-only-input"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
            />

            <FileText
              size={24}
              strokeWidth={1.75}
              absoluteStrokeWidth
              className="ats-dropzone-icon"
              aria-hidden="true"
            />
            <p className="ats-dropzone-title">{PT_BR.atsDropzoneTitle}</p>
            <p className="ats-dropzone-hint">{PT_BR.atsDropzoneHint}</p>

            <button
              type="button"
              className="primary has-icon"
              disabled={isAnalyzing}
              onClick={() => fileInputRef.current?.click()}
            >
              {isAnalyzing ? (
                <Loader2
                  size={15}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="spin-icon"
                  aria-hidden="true"
                />
              ) : (
                <FileUp
                  size={15}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
              )}
              <span>
                {isAnalyzing
                  ? PT_BR.atsAnalyzing
                  : extracted
                    ? PT_BR.atsReplaceFileButton
                    : PT_BR.atsSelectFileButton}
              </span>
            </button>

            {extracted && (
              <div className="ats-file-pill">
                <FileCheck2
                  size={14}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>
                  {extracted.fileName} · {formatFileSize(extracted.fileSize)}
                </span>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="ats-error-box" role="alert">
              <XCircle
                size={16}
                strokeWidth={2}
                absoluteStrokeWidth
                className="section-icon"
                aria-hidden="true"
              />
              <span>{errorMessage}</span>
            </div>
          )}
        </section>

        <section className="surface-card search-stack" aria-label={PT_BR.atsTargetTitle}>
          <h2 className="section-title">
            <Tag
              size={16}
              strokeWidth={2}
              absoluteStrokeWidth
              className="section-icon"
              aria-hidden="true"
            />
            <span>{PT_BR.atsTargetTitle}</span>
          </h2>

          <div className="ats-active-keywords">
            <span className="helper-text">{PT_BR.atsActiveKeywordsLabel}</span>
            {searchKeywords.length > 0 ? (
              <div className="ats-tag-row">
                {searchKeywords.map((term) => (
                  <span key={term} className="badge">
                    {term}
                  </span>
                ))}
              </div>
            ) : (
              <span className="helper-text">{PT_BR.atsNoActiveKeywords}</span>
            )}
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor="ats-job-description">
              <Sparkles
                size={15}
                strokeWidth={2}
                absoluteStrokeWidth
                className="field-icon"
                aria-hidden="true"
              />
              <span>{PT_BR.atsJobDescriptionLabel}</span>
            </label>
            <textarea
              id="ats-job-description"
              className="ats-textarea"
              rows={5}
              value={jobDescription}
              placeholder={PT_BR.atsJobDescriptionPlaceholder}
              onChange={(e) => setJobDescription(e.target.value)}
            />
          </div>
        </section>
      </section>

      <section className="column-stack" aria-label={PT_BR.atsResultsTitle}>
        {!report ? (
          <section className="surface-card empty-state">
            <FileCheck2
              size={24}
              strokeWidth={1.75}
              absoluteStrokeWidth
              className="empty-state-icon"
              aria-hidden="true"
            />
            <p className="empty-state-title">{PT_BR.atsEmptyTitle}</p>
            <p className="empty-state-hint">{PT_BR.atsEmptyHint}</p>
          </section>
        ) : (
          <>
            <section className="surface-card ats-score-card">
              <div className="ats-score-header">
                <div className="ats-score-number-wrap">
                  <span className={`ats-score-number tier-${report.tier}`}>
                    {report.score}
                  </span>
                  <span className="ats-score-max">/ 100</span>
                </div>
                <div className="ats-score-copy">
                  <div className="ats-tier-row">
                    <span className={`ats-tier-badge tier-${report.tier}`}>
                      {report.tierLabel}
                    </span>
                    <span className="results-meta">
                      {PT_BR.atsMetaPages(
                        report.pageCount,
                        report.wordCount,
                        report.format,
                      )}
                    </span>
                  </div>
                  <p className="ats-score-summary">{report.summary}</p>
                </div>
              </div>

              <div className="ats-categories-grid">
                {report.categories.map((cat) => {
                  const pct =
                    cat.maxScore > 0
                      ? Math.round((cat.score / cat.maxScore) * 100)
                      : 0
                  return (
                    <div key={cat.id} className="ats-category-row">
                      <div className="ats-category-head">
                        <span>{cat.label}</span>
                        <span className="ats-category-pts">
                          {cat.score}/{cat.maxScore}
                        </span>
                      </div>
                      <div className="ats-progress-track" aria-hidden="true">
                        <div
                          className="ats-progress-fill"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>

            {report.hasTargetKeywords && (
              <section className="surface-card search-stack">
                <h2 className="section-title">
                  <Tag
                    size={16}
                    strokeWidth={2}
                    absoluteStrokeWidth
                    className="section-icon"
                    aria-hidden="true"
                  />
                  <span>{PT_BR.atsKeywordsTitle}</span>
                </h2>

                {report.matchedKeywords.length > 0 && (
                  <div className="ats-kw-group">
                    <span className="ats-kw-label">
                      {PT_BR.atsMatchedLabel} ({report.matchedKeywords.length})
                    </span>
                    <div className="ats-tag-row">
                      {report.matchedKeywords.map((kw) => (
                        <span key={kw} className="ats-kw-chip matched">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {report.missingKeywords.length > 0 && (
                  <div className="ats-kw-group">
                    <span className="ats-kw-label">
                      {PT_BR.atsMissingLabel} ({report.missingKeywords.length})
                    </span>
                    <div className="ats-tag-row">
                      {report.missingKeywords.map((kw) => (
                        <span key={kw} className="ats-kw-chip missing">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            <section className="surface-card search-stack">
              <h2 className="section-title">
                <AlertTriangle
                  size={16}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="section-icon"
                  aria-hidden="true"
                />
                <span>
                  {PT_BR.atsImprovementsTitle} ({improvements.length})
                </span>
              </h2>

              {improvements.length === 0 ? (
                <p className="ats-check-detail">{PT_BR.atsAllGoodTitle}</p>
              ) : (
                <ul className="ats-check-list">
                  {improvements.map((item) => (
                    <CheckRow key={item.id} item={item} />
                  ))}
                </ul>
              )}
            </section>

            <section className="surface-card search-stack">
              <h2 className="section-title">
                <CheckCircle2
                  size={16}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="section-icon"
                  aria-hidden="true"
                />
                <span>
                  {PT_BR.atsPassedTitle} ({passed.length})
                </span>
              </h2>

              <ul className="ats-check-list">
                {passed.map((item) => (
                  <CheckRow key={item.id} item={item} />
                ))}
              </ul>
            </section>
          </>
        )}
      </section>
    </div>
  )
}
