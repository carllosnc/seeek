import { useMemo, useState } from 'react'
import {
  WarningCircle as AlertCircle,
  ArrowSquareOut as ExternalLink,
  FileText as FileCheck2,
  NotePencil as FilePenLine,
  Globe,
  LinkSimple as Link2,
  ArrowCounterClockwise as RotateCcw,
  MagnifyingGlass as Search,
  SlidersHorizontal,
} from '@phosphor-icons/react'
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
              <svg
                viewBox="0 0 2620 364"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label={PT_BR.appName}
                role="img"
                style={{ height: '28px', width: 'auto', display: 'block' }}
              >
                <path d="M2555.86 361.448H2426.72L2387.88 251.223L2358.62 361.196H2229.48L2326.08 0.252228L2455.22 0L2411.33 164.203L2490.28 77.6874H2619.43L2501.63 206.83L2555.86 361.448Z" fill="#000000"/>
                <path d="M2236.79 238.611H2014.57L2008.77 260.303C2006.76 267.534 2005.75 273.84 2005.75 279.221C2005.75 295.195 2014.24 303.183 2031.22 303.183C2053.75 303.183 2068.22 291.412 2074.61 267.87H2224.94C2192.15 331.937 2122.19 363.97 2015.08 363.97C1909.31 363.97 1856.43 332.61 1856.43 269.888C1856.43 258.285 1858.36 245.421 1862.23 231.296L1868.28 207.839C1891.99 119.39 1966.65 75.165 2092.26 75.165C2198.2 75.165 2251.17 106.274 2251.17 168.491C2251.17 180.598 2249.15 193.798 2245.11 208.091L2236.79 238.611ZM2096.3 188.417L2099.07 178.328C2100.92 171.433 2101.85 165.296 2101.85 159.915C2102.18 143.436 2093.78 135.196 2076.62 135.196C2053.92 135.196 2038.7 149.573 2030.97 178.328L2028.2 188.417H2096.3Z" fill="#000000"/>
                <path d="M1839.78 238.611H1617.56L1611.76 260.303C1609.74 267.534 1608.73 273.84 1608.73 279.221C1608.73 295.195 1617.23 303.183 1634.21 303.183C1656.74 303.183 1671.2 291.412 1677.59 267.87H1827.92C1795.13 331.937 1725.18 363.97 1618.07 363.97C1512.3 363.97 1459.41 332.61 1459.41 269.888C1459.41 258.285 1461.35 245.421 1465.21 231.296L1471.27 207.839C1494.98 119.39 1569.64 75.165 1695.25 75.165C1801.19 75.165 1854.16 106.274 1854.16 168.491C1854.16 180.598 1852.14 193.798 1848.1 208.091L1839.78 238.611ZM1699.29 188.417L1702.06 178.328C1703.91 171.433 1704.83 165.296 1704.83 159.915C1705.17 143.436 1696.76 135.196 1679.61 135.196C1656.91 135.196 1641.69 149.573 1633.96 178.328L1631.18 188.417H1699.29Z" fill="#000000"/>
                <path d="M1457.65 165.464H1313.37C1314.38 161.765 1314.88 158.317 1314.88 155.123C1314.88 141.838 1305.38 135.196 1286.38 135.196C1258.47 135.196 1244.51 143.352 1244.51 159.663C1244.51 170.256 1260.65 178.412 1292.94 184.129C1344.4 193.378 1376.51 200.776 1389.29 206.326C1415.52 217.76 1428.64 234.66 1428.64 257.024C1428.64 262.91 1427.8 269.047 1426.12 275.437C1410.31 334.459 1341.96 363.97 1221.05 363.97C1110.07 363.97 1056.18 333.787 1059.37 273.419H1203.65C1202.64 276.95 1202.14 280.229 1202.14 283.256C1202.14 296.877 1212.56 303.687 1233.41 303.687C1262.67 303.687 1277.3 295.532 1277.3 279.221C1277.3 268.795 1261.16 260.724 1228.87 255.006C1177.92 245.926 1145.8 238.527 1132.52 232.81C1106.29 221.544 1093.17 204.644 1093.17 182.111C1093.17 176.394 1094.01 170.256 1095.69 163.698C1111.67 104.508 1180.11 74.9128 1301.01 74.9128C1408.63 74.9128 1460.84 105.097 1457.65 165.464Z" fill="#000000"/>
                <path d="M1055.09 231.044C1031.38 319.662 965.963 363.97 858.849 363.97C835.98 363.97 816.474 359.682 800.331 351.107L797.557 361.448H668.414L765.271 0.252197H894.414L871.208 87.2721C891.219 79.2007 912.827 75.165 936.032 75.165C1023.64 75.165 1067.53 104.676 1067.7 163.698C1067.7 176.983 1065.59 191.612 1061.39 207.587L1055.09 231.044ZM892.9 260.303L914.844 178.328C916.694 171.097 917.619 164.875 917.619 159.663C917.619 143.52 909.127 135.448 892.144 135.448C869.443 135.448 854.309 149.742 846.742 178.328L824.798 260.303C822.78 267.534 821.771 273.755 821.771 278.968C821.771 295.111 830.263 303.182 847.246 303.182C869.947 303.182 885.165 288.889 892.9 260.303Z" fill="#000000"/>
                <path d="M678.251 231.044C654.541 319.662 579.881 363.97 454.269 363.97C347.828 363.97 294.943 332.273 295.616 268.879C295.784 257.276 297.718 244.665 301.417 231.044L307.47 207.839C331.18 119.39 405.841 75.165 531.452 75.165C637.221 75.165 690.106 106.526 690.106 169.247C690.106 181.018 688.172 193.882 684.305 207.839L678.251 231.044ZM516.066 260.303L538.01 178.328C539.86 171.097 540.785 164.875 540.785 159.663C540.785 143.52 532.293 135.448 515.309 135.448C492.609 135.448 477.475 149.742 469.908 178.328L447.964 260.303C445.946 267.534 444.937 273.755 444.937 278.968C444.937 295.111 453.429 303.183 470.412 303.183C493.113 303.183 508.331 288.889 516.066 260.303Z" fill="#000000"/>
                <path d="M267.87 260.555C249.878 327.817 207.25 361.448 139.989 361.448H0L20.9352 284.013H48.1763C87.6926 284.013 111.907 267.197 120.819 233.567L162.689 77.6873H293.85L183.372 0.252197H337.738L267.87 260.555Z" fill="#000000"/>
              </svg>
            </h1>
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
                  className="section-icon"
                  aria-hidden="true"
                />
                <span>{PT_BR.setupTitle}</span>
              </h2>
              <button type="button" className="has-icon" onClick={handleClearAll}>
                <RotateCcw
                  size={15}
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
                aria-hidden="true"
              />
              <span>{PT_BR.openSelectedButton}</span>
            </button>
          </div>

          {popupNotice && (
            <div className="notice-box" role="status">
              <AlertCircle
                size={16}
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
