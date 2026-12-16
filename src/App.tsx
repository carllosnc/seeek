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
                viewBox="0 0 493 138"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                aria-label={PT_BR.appName}
                role="img"
                style={{ height: '28px', width: 'auto', display: 'block' }}
              >
                <path d="M420.629 111.629L420.894 68.1439H425.667L450.326 33.9394H491.424L450.061 87.2348H439.72L420.629 111.629ZM387.75 135.758V0H424.341V135.758H387.75ZM450.591 135.758L427.258 95.4545L451.121 69.4697L492.485 135.758H450.591Z" fill="black"/>
                <path d="M339.77 137.614C328.899 137.614 319.531 135.537 311.664 131.383C303.842 127.184 297.81 121.174 293.568 113.352C289.37 105.486 287.27 96.0732 287.27 85.1136C287.27 74.596 289.392 65.404 293.634 57.5379C297.877 49.6717 303.865 43.5511 311.598 39.1761C319.332 34.8011 328.457 32.6136 338.975 32.6136C346.664 32.6136 353.625 33.8068 359.856 36.1932C366.087 38.5795 371.412 42.0486 375.831 46.6004C380.25 51.108 383.653 56.5878 386.039 63.0398C388.426 69.4918 389.619 76.7614 389.619 84.8485V93.3333H298.672V73.1818H355.945C355.901 70.2652 355.149 67.702 353.691 65.4924C352.277 63.2386 350.354 61.4931 347.924 60.2557C345.537 58.9741 342.82 58.3333 339.77 58.3333C336.81 58.3333 334.092 58.9741 331.617 60.2557C329.142 61.4931 327.154 63.2165 325.651 65.4261C324.193 67.6357 323.419 70.221 323.331 73.1818V94.9242C323.331 98.1944 324.016 101.111 325.386 103.674C326.756 106.237 328.722 108.248 331.286 109.706C333.849 111.165 336.942 111.894 340.566 111.894C343.085 111.894 345.383 111.54 347.46 110.833C349.581 110.126 351.393 109.11 352.895 107.784C354.398 106.414 355.503 104.779 356.21 102.879H389.619C388.47 109.949 385.752 116.092 381.466 121.307C377.179 126.477 371.5 130.499 364.43 133.371C357.403 136.199 349.183 137.614 339.77 137.614Z" fill="black"/>
                <path d="M243.003 137.614C232.132 137.614 222.763 135.537 214.897 131.383C207.075 127.184 201.043 121.174 196.8 113.352C192.602 105.486 190.503 96.0732 190.503 85.1136C190.503 74.596 192.624 65.404 196.866 57.5379C201.109 49.6717 207.097 43.5511 214.83 39.1761C222.564 34.8011 231.69 32.6136 242.207 32.6136C249.897 32.6136 256.857 33.8068 263.088 36.1932C269.319 38.5795 274.644 42.0486 279.063 46.6004C283.483 51.108 286.885 56.5878 289.272 63.0398C291.658 69.4918 292.851 76.7614 292.851 84.8485V93.3333H201.904V73.1818H259.177C259.133 70.2652 258.382 67.702 256.923 65.4924C255.509 63.2386 253.587 61.4931 251.156 60.2557C248.77 58.9741 246.052 58.3333 243.003 58.3333C240.042 58.3333 237.324 58.9741 234.849 60.2557C232.375 61.4931 230.386 63.2165 228.883 65.4261C227.425 67.6357 226.652 70.221 226.563 73.1818V94.9242C226.563 98.1944 227.248 101.111 228.618 103.674C229.988 106.237 231.955 108.248 234.518 109.706C237.081 111.165 240.174 111.894 243.798 111.894C246.317 111.894 248.615 111.54 250.692 110.833C252.813 110.126 254.625 109.11 256.128 107.784C257.63 106.414 258.735 104.779 259.442 102.879H292.851C291.702 109.949 288.984 116.092 284.698 121.307C280.411 126.477 274.733 130.499 267.662 133.371C260.635 136.199 252.416 137.614 243.003 137.614Z" fill="black"/>
                <path d="M146.235 137.614C135.364 137.614 125.995 135.537 118.129 131.383C110.307 127.184 104.275 121.174 100.032 113.352C95.8341 105.486 93.735 96.0732 93.735 85.1136C93.735 74.596 95.8562 65.404 100.099 57.5379C104.341 49.6717 110.329 43.5511 118.063 39.1761C125.796 34.8011 134.922 32.6136 145.44 32.6136C153.129 32.6136 160.089 33.8068 166.32 36.1932C172.551 38.5795 177.876 42.0486 182.296 46.6004C186.715 51.108 190.118 56.5878 192.504 63.0398C194.89 69.4918 196.084 76.7614 196.084 84.8485V93.3333H105.137V73.1818H162.409C162.365 70.2652 161.614 67.702 160.155 65.4924C158.741 63.2386 156.819 61.4931 154.388 60.2557C152.002 58.9741 149.284 58.3333 146.235 58.3333C143.274 58.3333 140.556 58.9741 138.082 60.2557C135.607 61.4931 133.618 63.2165 132.116 65.4261C130.657 67.6357 129.884 70.221 129.796 73.1818V94.9242C129.796 98.1944 130.481 101.111 131.851 103.674C133.221 106.237 135.187 108.248 137.75 109.706C140.313 111.165 143.407 111.894 147.03 111.894C149.549 111.894 151.847 111.54 153.924 110.833C156.046 110.126 157.857 109.11 159.36 107.784C160.863 106.414 161.967 104.779 162.674 102.879H196.084C194.935 109.949 192.217 116.092 187.93 121.307C183.643 126.477 177.965 130.499 170.894 133.371C163.868 136.199 155.648 137.614 146.235 137.614Z" fill="black"/>
                <path d="M97.5758 67.0833H63.9015C63.7247 65.0063 62.9956 63.2165 61.714 61.714C60.4324 60.2115 58.7752 59.0625 56.7424 58.267C54.7538 57.4274 52.5442 57.0076 50.1136 57.0076C46.976 57.0076 44.2803 57.5821 42.0265 58.7311C39.7727 59.8801 38.6679 61.5152 38.7121 63.6364C38.6679 65.1389 39.3087 66.5309 40.6345 67.8125C42.0044 69.0941 44.6338 70.0884 48.5227 70.7955L69.2045 74.5076C79.6338 76.4078 87.3895 79.6117 92.4716 84.1193C97.5979 88.5827 100.183 94.5707 100.227 102.083C100.183 109.331 98.0177 115.628 93.7311 120.975C89.4886 126.278 83.6774 130.388 76.2973 133.305C68.9615 136.177 60.5871 137.614 51.1742 137.614C35.6187 137.614 23.4438 134.432 14.6496 128.068C5.89962 121.705 1.01641 113.308 0 102.879H36.3258C36.8119 106.105 38.4028 108.602 41.0985 110.369C43.8384 112.093 47.2854 112.955 51.4394 112.955C54.798 112.955 57.56 112.38 59.7254 111.231C61.935 110.082 63.0619 108.447 63.1061 106.326C63.0619 104.381 62.0896 102.835 60.1894 101.686C58.3333 100.537 55.4167 99.6086 51.4394 98.9015L33.4091 95.7197C23.024 93.9078 15.2462 90.4609 10.0758 85.3788C4.9053 80.2967 2.34217 73.7563 2.38636 65.7576C2.34217 58.6869 4.19823 52.6989 7.95454 47.7936C11.755 42.8441 17.1686 39.0878 24.1951 36.5246C31.2658 33.9173 39.6402 32.6136 49.3182 32.6136C64.0341 32.6136 75.6345 35.6629 84.1193 41.7614C92.6484 47.8598 97.1338 56.3005 97.5758 67.0833Z" fill="black"/>
              </svg>
            </h1>
          </div>

          <div className="app-tabs" role="tablist" aria-label="Modos do seeek">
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
