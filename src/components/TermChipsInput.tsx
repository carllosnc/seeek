import type { ClipboardEvent, KeyboardEvent, ReactNode } from 'react'
import { Plus, X } from 'lucide-react'
import { PT_BR } from '../data/ptBR'
import { dedupeTerms, mergeActiveTerms } from '../lib/normalize'

interface TermChipsInputProps {
  id: string
  label: string
  icon?: ReactNode
  placeholder: string
  terms: string[]
  draft: string
  onTermsChange: (nextTerms: string[]) => void
  onDraftChange: (nextDraft: string) => void
  helperText?: string
}

export function TermChipsInput({
  id,
  label,
  icon,
  placeholder,
  terms,
  draft,
  onTermsChange,
  onDraftChange,
  helperText,
}: TermChipsInputProps) {
  function commitText(rawText: string, remainingDraft = '') {
    const next = mergeActiveTerms(terms, rawText)
    if (next.length !== terms.length) {
      onTermsChange(next)
    }
    onDraftChange(remainingDraft)
  }

  function handleInputChange(value: string) {
    if (!value.includes(',')) {
      onDraftChange(value)
      return
    }

    const segments = value.split(',')
    const trailing = segments.pop() ?? ''
    const ready = segments.join(',')
    if (ready.trim()) {
      commitText(ready, trailing.trimStart())
    } else {
      onDraftChange(trailing.trimStart())
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitText(draft, '')
      return
    }

    if (event.key === 'Backspace' && draft === '' && terms.length > 0) {
      event.preventDefault()
      onTermsChange(terms.slice(0, -1))
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text')
    if (!pasted.includes(',') && !pasted.includes('\n')) return

    event.preventDefault()
    const combined = `${draft} ${pasted}`.replace(/\n+/g, ',')
    const parts = combined.split(',')
    onTermsChange(dedupeTerms([...terms, ...parts]))
    onDraftChange('')
  }

  function removeTerm(index: number) {
    onTermsChange(terms.filter((_, idx) => idx !== index))
  }

  return (
    <div className="field-group">
      <label className="field-label" htmlFor={id}>
        {icon}
        <span>{label}</span>
      </label>

      <div className="chips-box">
        {terms.map((term, index) => (
          <span key={term.toLowerCase()} className="term-chip">
            <span>{term}</span>
            <button
              type="button"
              className="chip-remove"
              aria-label={`${PT_BR.removeTermPrefix} ${term}`}
              onClick={() => removeTerm(index)}
            >
              <X size={13} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            </button>
          </span>
        ))}

        <div className="chips-input-row">
          <input
            id={id}
            type="text"
            className="chips-input"
            value={draft}
            placeholder={terms.length === 0 ? placeholder : ''}
            onChange={(e) => handleInputChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            onBlur={() => {
              if (draft.trim()) {
                commitText(draft, '')
              }
            }}
          />
          {draft.trim().length > 0 && (
            <button
              type="button"
              className="chip-add-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => commitText(draft, '')}
            >
              <Plus size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
              <span>{PT_BR.addTermButton}</span>
            </button>
          )}
        </div>
      </div>

      {helperText && <p className="field-helper">{helperText}</p>}
    </div>
  )
}
