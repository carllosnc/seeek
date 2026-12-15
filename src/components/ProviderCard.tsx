import { useEffect, useState } from 'react'
import { PT_BR } from '../data/ptBR'
import type { ProviderCardResult } from '../providers/types'

interface ProviderCardProps {
  card: ProviderCardResult
}

export function ProviderCard({ card }: ProviderCardProps) {
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!copiedUrl) return
    const timer = window.setTimeout(() => setCopiedUrl(null), 1800)
    return () => window.clearTimeout(timer)
  }, [copiedUrl])

  async function handleCopy(url: string) {
    if (!navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(url)
      setCopiedUrl(url)
    } catch {
      // Clipboard API may be unavailable in restricted contexts.
    }
  }

  return (
    <article
      className="surface-card provider-card"
      data-testid={`provider-card-${card.id}`}
    >
      <div className="provider-card-top">
        <div className="provider-name-row">
          <h3 className="provider-name">{card.name}</h3>
          <span className="badge">{card.category}</span>
        </div>

        <div className="filter-badges">
          {card.appliedFilters.map((filterLabel) => (
            <span key={filterLabel} className="badge">
              {filterLabel}
            </span>
          ))}
        </div>
      </div>

      {card.links.map((link) => {
        const isCopied = copiedUrl === link.url
        return (
          <div key={link.url} className="link-row">
            <div className="link-preview">{link.url}</div>
            <div className="link-actions">
              <span className="link-label">{link.label}</span>
              <div className="action-buttons">
                <button type="button" onClick={() => handleCopy(link.url)}>
                  {isCopied ? PT_BR.copiedLinkButton : PT_BR.copyLinkButton}
                </button>
                <a
                  className="button-link"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {PT_BR.openLinkButton}
                </a>
              </div>
            </div>
          </div>
        )
      })}
    </article>
  )
}
