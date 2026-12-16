import { useMemo, useState } from 'react'
import {
  AlertCircle,
  Briefcase,
  ExternalLink,
  FileCheck2,
  FilePenLine,
  Globe,
  Link2,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
import { AtsChecker } from './components/AtsChecker'
import { ResumeBuilder } from './components/ResumeBuilder'
import { FiltersBar } from './components/FiltersBar'
import { ProviderCard } from './components/ProviderCard'
import { TermChipsInput } from './components/TermChipsInput'
import { PT_BR } from './data/ptBR'
import { mergeActiveTerms } from './lib/normalize'
import {
  loadSelectedProviders,
  saveSelectedProviders,
} from './lib/storage'
import {
  generateProviderLinks,
  PROVIDERS_META,
} from './providers/brazilProviders'
import type { ProviderId, SearchQuery } from './providers/types'

type AppTab = 'search' | 'ats' | 'builder'

const INITIAL_QUERY: SearchQuery = {
  terms: [],
  draftTerm: '',
  combineMode: 'or',
  workMode: 'all',
  location: '',
  freshness: '24h',
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('search')
  const [query, setQuery] = useState<SearchQuery>(INITIAL_QUERY)
  const [selectedProviders, setSelectedProviders] = useState<ProviderId[]>(() =>
    loadSelectedProviders(),
  )
  const [popupNotice, setPopupNotice] = useState<string | null>(null)

  const activeKeywords = useMemo(
    () => mergeActiveTerms(query.terms, query.draftTerm),
    [query.terms, query.draftTerm],
  )
  const hasKeywords = activeKeywords.length > 0

  const results = useMemo(
    () => generateProviderLinks(query, selectedProviders),
    [query, selectedProviders],
  )

  const totalLinks = useMemo(
    () => results.reduce((sum, card) => sum + card.links.length, 0),
    [results],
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
        <div className="app-header-top">
          <div>
            <h1 className="app-title">
              <Briefcase
                size={24}
                strokeWidth={2}
                absoluteStrokeWidth
                className="title-icon"
                aria-hidden="true"
              />
              <span>{PT_BR.appName}</span>
            </h1>
            <p className="app-subtitle">{PT_BR.appSubtitle}</p>
          </div>

          <div className="app-tabs" role="tablist" aria-label="Modos do jobseek">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'search'}
              className={`app-tab has-icon ${activeTab === 'search' ? 'active' : ''}`}
              onClick={() => setActiveTab('search')}
            >
              <Search
                size={15}
                strokeWidth={2}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>{PT_BR.tabSearch}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ats'}
              className={`app-tab has-icon ${activeTab === 'ats' ? 'active' : ''}`}
              onClick={() => setActiveTab('ats')}
            >
              <FileCheck2
                size={15}
                strokeWidth={2}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>{PT_BR.tabAts}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'builder'}
              className={`app-tab has-icon ${activeTab === 'builder' ? 'active' : ''}`}
              onClick={() => setActiveTab('builder')}
            >
              <FilePenLine
                size={15}
                strokeWidth={2}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>Criar currículo</span>
            </button>
          </div>
        </div>
      </header>

      <div style={{ display: activeTab === 'ats' ? undefined : 'none' }}>
        <AtsChecker searchKeywords={activeKeywords} />
      </div>
      <div style={{ display: activeTab === 'builder' ? undefined : 'none' }}>
        <ResumeBuilder searchKeywords={activeKeywords} />
      </div>
      {activeTab === 'search' && (
        <div className="two-column-layout">
        <section className="column-stack" aria-label={PT_BR.setupTitle}>
          <section className="surface-card search-stack">
            <div className="section-header">
              <h2 className="section-title">
                <SlidersHorizontal
                  size={16}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="section-icon"
                  aria-hidden="true"
                />
                <span>{PT_BR.setupTitle}</span>
              </h2>
              <button type="button" className="has-icon" onClick={handleClearAll}>
                <RotateCcw
                  size={15}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
                <span>{PT_BR.clearAllButton}</span>
              </button>
            </div>

            <TermChipsInput
              id="keywords-input"
              label={PT_BR.keywordsLabel}
              icon={
                <Search
                  size={15}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="field-icon"
                  aria-hidden="true"
                />
              }
              placeholder={PT_BR.keywordsPlaceholder}
              terms={query.terms}
              draft={query.draftTerm ?? ''}
              onTermsChange={(terms) => updateQuery({ terms })}
              onDraftChange={(draftTerm) => updateQuery({ draftTerm })}
              helperText={PT_BR.keywordsHelper}
            />

            <FiltersBar
              combineMode={query.combineMode}
              workMode={query.workMode}
              location={query.location}
              freshness={query.freshness}
              onChange={updateQuery}
            />
          </section>

          <section
            className="surface-card search-stack"
            aria-label={PT_BR.providersTitle}
          >
            <h2 className="section-title">
              <Globe
                size={16}
                strokeWidth={2}
                absoluteStrokeWidth
                className="section-icon"
                aria-hidden="true"
              />
              <span>{PT_BR.providersTitle}</span>
            </h2>
            <ul className="provider-list">
              {PROVIDERS_META.map((provider) => {
                const isActive = selectedProviders.includes(provider.id)
                return (
                  <li key={provider.id} className="provider-list-row">
                    <label className="provider-list-item">
                      <input
                        type="checkbox"
                        checked={isActive}
                        onChange={() => toggleProvider(provider.id)}
                      />
                      <span>{provider.name}</span>
                    </label>
                  </li>
                )
              })}
            </ul>
          </section>
        </section>

        <section className="column-stack" aria-label={PT_BR.resultsTitle}>
          <div className="surface-card results-toolbar">
            <div className="results-summary">
              <h2 className="section-title">
                <Link2
                  size={16}
                  strokeWidth={2}
                  absoluteStrokeWidth
                  className="section-icon"
                  aria-hidden="true"
                />
                <span>{PT_BR.resultsTitle}</span>
              </h2>
              {results.length > 0 && (
                <span className="results-meta">
                  {PT_BR.resultsCount(results.length, totalLinks)}
                </span>
              )}
            </div>
            <button
              type="button"
              className="primary has-icon"
              disabled={results.length === 0}
              onClick={handleOpenSelected}
            >
              <ExternalLink
                size={15}
                strokeWidth={2}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>{PT_BR.openSelectedButton}</span>
            </button>
          </div>

          {popupNotice && (
            <div className="notice-box" role="status">
              <AlertCircle
                size={16}
                strokeWidth={2}
                absoluteStrokeWidth
                className="section-icon"
                aria-hidden="true"
              />
              <span>{popupNotice}</span>
            </div>
          )}

          {!hasKeywords ? (
            <section className="surface-card empty-state">
              <Search
                size={24}
                strokeWidth={1.75}
                absoluteStrokeWidth
                className="empty-state-icon"
                aria-hidden="true"
              />
              <p className="empty-state-title">{PT_BR.emptyStateTitle}</p>
              <p className="empty-state-hint">{PT_BR.emptyStateHint}</p>
            </section>
          ) : results.length === 0 ? (
            <section className="surface-card empty-state">
              <p className="empty-state-hint">{PT_BR.noProvidersSelected}</p>
            </section>
          ) : (
            <div className="results-list">
              {results.map((card) => (
                <ProviderCard key={card.id} card={card} />
              ))}
            </div>
          )}
        </section>
        </div>
      )}
    </main>
  )
}
