import { useState, type FormEvent } from 'react'
import { PT_BR } from '../data/ptBR'
import type { SearchPreset } from '../lib/storage'

interface PresetsBarProps {
  presets: SearchPreset[]
  canSave: boolean
  onSave: (name: string) => void
  onLoad: (preset: SearchPreset) => void
  onDelete: (id: string) => void
}

export function PresetsBar({
  presets,
  canSave,
  onSave,
  onLoad,
  onDelete,
}: PresetsBarProps) {
  const [presetName, setPresetName] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave || !presetName.trim()) return
    onSave(presetName)
    setPresetName('')
  }

  return (
    <section className="surface-card search-stack" aria-label={PT_BR.presetsTitle}>
      <div className="section-header">
        <h2 className="section-title">{PT_BR.presetsTitle}</h2>
      </div>

      <form className="presets-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="text-input"
          value={presetName}
          placeholder={PT_BR.presetNamePlaceholder}
          aria-label={PT_BR.presetNamePlaceholder}
          onChange={(e) => setPresetName(e.target.value)}
        />
        <button
          type="submit"
          disabled={!canSave || presetName.trim().length === 0}
        >
          {PT_BR.savePresetButton}
        </button>
      </form>

      {presets.length > 0 && (
        <div className="presets-list">
          {presets.map((preset) => (
            <div key={preset.id} className="preset-pill">
              <button
                type="button"
                className="preset-load-btn"
                onClick={() => onLoad(preset)}
              >
                {preset.name}
              </button>
              <button
                type="button"
                className="preset-delete-btn"
                aria-label={`${PT_BR.deletePresetPrefix} ${preset.name}`}
                onClick={() => onDelete(preset.id)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
