import { Calendar, Laptop, MapPin } from 'lucide-react'
import { PT_BR } from '../data/ptBR'
import type { CombineMode, Freshness, WorkMode } from '../providers/types'

interface FiltersState {
  combineMode: CombineMode
  workMode: WorkMode
  location: string
  freshness: Freshness
}

interface FiltersBarProps extends FiltersState {
  onChange: (patch: Partial<FiltersState>) => void
}

export function FiltersBar({
  combineMode,
  workMode,
  location,
  freshness,
  onChange,
}: FiltersBarProps) {
  return (
    <div className="filters-stack">
      <div className="field-group">
        <span className="field-label" id="combine-mode-label">
          {PT_BR.combineLabel}
        </span>
        <div
          className="segmented"
          role="group"
          aria-labelledby="combine-mode-label"
        >
          {PT_BR.combineOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              className={
                combineMode === option.value
                  ? 'segmented-btn active'
                  : 'segmented-btn'
              }
              aria-pressed={combineMode === option.value}
              onClick={() => onChange({ combineMode: option.value })}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="filters-row">
        <div className="field-group">
          <label className="field-label" htmlFor="work-mode-select">
            <Laptop
              size={15}
              strokeWidth={2}
              absoluteStrokeWidth
              className="field-icon"
              aria-hidden="true"
            />
            <span>{PT_BR.workModeLabel}</span>
          </label>
          <select
            id="work-mode-select"
            className="text-input"
            value={workMode}
            onChange={(e) => onChange({ workMode: e.target.value as WorkMode })}
          >
            {PT_BR.workModeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="freshness-select">
            <Calendar
              size={15}
              strokeWidth={2}
              absoluteStrokeWidth
              className="field-icon"
              aria-hidden="true"
            />
            <span>{PT_BR.freshnessLabel}</span>
          </label>
          <select
            id="freshness-select"
            className="text-input"
            value={freshness}
            onChange={(e) =>
              onChange({ freshness: e.target.value as Freshness })
            }
          >
            {PT_BR.freshnessOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="location-input">
          <MapPin
            size={15}
            strokeWidth={2}
            absoluteStrokeWidth
            className="field-icon"
            aria-hidden="true"
          />
          <span>{PT_BR.locationLabel}</span>
        </label>
        <input
          id="location-input"
          type="text"
          className="text-input"
          value={location}
          placeholder={PT_BR.locationPlaceholder}
          onChange={(e) => onChange({ location: e.target.value })}
        />
      </div>
    </div>
  )
}
