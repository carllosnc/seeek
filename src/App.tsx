import { useMemo, useState } from 'react'
import { FiltersBar } from './components/FiltersBar'
import { PresetsBar } from './components/PresetsBar'
import { ProviderCard } from './components/ProviderCard'
import { TermChipsInput } from './components/TermChipsInput'
import { PT_BR } from './data/ptBR'
import { mergeActiveTerms } from './lib/normalize'
import {
  deletePreset,
  loadPresets,
  loadSelectedProviders,
  savePreset,
  saveSelectedProviders,
  type SearchPreset,
} from './lib/storage'
import {
  generateProviderLinks,
  PROVIDERS_META,
} from './providers/brazilProviders'
import type { ProviderId, SearchQuery } from './providers/types'

const INITIAL_QUERY: SearchQuery = {
  terms: [],
  draftTerm: '',
  excludeTerms: [],
  draftExclude: '',
  combineMode: 'or',
  workMode: 'all',
  location: '',
  freshness: 'any',
  includeHiringPosts: true,
}

export default function App() {
  const [query, setQuery] = useState<SearchQuery>(INITIAL_QUERY)
  const [selectedProviders, setSelectedProviders] = useState<ProviderId[]>(() =>
    loadSelectedProviders(),
  )
  const [presets, setPresets] = useState<SearchPreset[]>(() => loadPresets())
  const [popupNotice, setPopupNotice] = useState<string | null>(null)

  const hasKeywords = useMemo(
    () => mergeActiveTerms(query.terms, query.draftTerm).length > 0,
    [query.terms, query.draftTerm],
  )

  const results = useMemo(
    () => generateProviderLinks(query, selectedProviders),
    [query, selectedProviders],
  )

  function updateQuery(patch: Partial<SearchQuery>) {
    setQuery((prev) => ({ ...prev, ...patch }))
    setPopupNotice(null)
  }

  function toggleProvider(id: ProviderId) {
    setSelectedProviders((prev) => {
      const exists = prev.includes(id)
      const next = exists
        ? prev.filter((item) => item !== id)
        : [...prev, id]
      saveSelectedProviders(next)
      return next
    })
  }

  function handleClearAll() {
    setQuery(INITIAL_QUERY)
    setPopupNotice(null)
  }

  function handleSavePreset(name: string) {
    const next = savePreset(name, query)
    setPresets(next)
  }

  function handleLoadPreset(preset: SearchPreset) {
    setQuery({
      ...preset.query,
      draftTerm: '',
      draftExclude: '',
    })
    setPopupNotice(null)
  }

  function handleDeletePreset(id: string) {
    setPresets(deletePreset(id))
  }

  function handleOpenSelected() {
    const urls = Array.from(
      new Set(results.flatMap((card) => card.links.map((link) => link.url))),
    )
    if (urls.length === 0) return

    let blockedCount = 0
    for (const url of urls) {
      const opened = window.open(url, '_blank')
      if (!opened || opened.closed) {
        blockedCount += 1
        continue
      }
      try {
        opened.opener = null
      } catch {
        // Ignore cross-origin opener assignment errors.
      }
    }

    setPopupNotice(
      blockedCount > 0 ? PT_BR.popupBlockedNotice(blockedCount) : null,
    )
  }

  return (
    <main className="page-shell">
      <header className="app-header">
        <h1 className="app-title">{PT_BR.appName}</h1>
        <p className="app-subtitle">{PT_BR.appSubtitle}</p>
      </header>

      <section className="surface-card search-stack">
        <TermChipsInput
          id="keywords-input"
          label={PT_BR.keywordsLabel}
          placeholder={PT_BR.keywordsPlaceholder}
          terms={query.terms}
          draft={query.draftTerm ?? ''}
          onTermsChange={(terms) => updateQuery({ terms })}
          onDraftChange={(draftTerm) => updateQuery({ draftTerm })}
          helperText={PT_BR.keywordsHelper}
        />

        <TermChipsInput
          id="exclude-input"
          label={PT_BR.excludeLabel}
          placeholder={PT_BR.excludePlaceholder}
          terms={query.excludeTerms}
          draft={query.draftExclude ?? ''}
          onTermsChange={(excludeTerms) => updateQuery({ excludeTerms })}
          onDraftChange={(draftExclude) => updateQuery({ draftExclude })}
          helperText={PT_BR.excludeHelper}
        />

        <FiltersBar
          combineMode={query.combineMode}
          workMode={query.workMode}
          location={query.location}
          freshness={query.freshness}
          includeHiringPosts={query.includeHiringPosts}
          onChange={updateQuery}
        />

        <div className="section-header">
          <button type="button" onClick={handleClearAll}>
            {PT_BR.clearAllButton}
          </button>
          <button
            type="button"
            className="primary"
            disabled={results.length === 0}
            onClick={handleOpenSelected}
          >
            {PT_BR.openSelectedButton}
          </button>
        </div>

        {popupNotice && (
          <div className="notice-box" role="status">
            {popupNotice}
          </div>
        )}
      </section>

      <PresetsBar
        presets={presets}
        canSave={hasKeywords}
        onSave={handleSavePreset}
        onLoad={handleLoadPreset}
        onDelete={handleDeletePreset}
      />

      <section className="surface-card search-stack" aria-label={PT_BR.providersTitle}>
        <h2 className="section-title">{PT_BR.providersTitle}</h2>
        <div className="provider-toggles">
          {PROVIDERS_META.map((provider) => {
            const isActive = selectedProviders.includes(provider.id)
            return (
              <label key={provider.id} className="provider-toggle">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={() => toggleProvider(provider.id)}
                />
                <span>{provider.name}</span>
              </label>
            )
          })}
        </div>
      </section>

      {!hasKeywords ? (
        <section className="surface-card empty-state">
          <p className="empty-state-title">{PT_BR.emptyStateTitle}</p>
          <p className="empty-state-hint">{PT_BR.emptyStateHint}</p>
        </section>
      ) : results.length === 0 ? (
        <section className="surface-card empty-state">
          <p className="empty-state-hint">{PT_BR.noProvidersSelected}</p>
        </section>
      ) : (
        <section className="results-list" aria-label="Links gerados">
          {results.map((card) => (
            <ProviderCard key={card.id} card={card} />
          ))}
        </section>
      )}
    </main>
  )
}
