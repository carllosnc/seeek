import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { PT_BR } from '../data/ptBR'
import type { ProviderCardResult } from '../providers/types'
import { ProviderLogo } from './ProviderLogo'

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
          <ProviderLogo id={card.id} />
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
            <a
              className="link-preview"
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {link.url}
            </a>
            <div className="link-actions">
              <span className="link-label">{link.label}</span>
              <div className="action-buttons">
                <button
                  type="button"
                  className="has-icon"
                  onClick={() => handleCopy(link.url)}
                >
                  <span className="icon-swap" aria-hidden="true">
                    <Check
                      size={15}
                      strokeWidth={2}
                      absoluteStrokeWidth
                      className={isCopied ? 'icon-layer shown' : 'icon-layer hidden'}
                    />
                    <Copy
                      size={15}
                      strokeWidth={2}
                      absoluteStrokeWidth
                      className={isCopied ? 'icon-layer hidden' : 'icon-layer shown'}
                    />
                  </span>
                  <span>{isCopied ? PT_BR.copiedLinkButton : PT_BR.copyLinkButton}</span>
                </button>
                <a
                  className="button-link has-icon"
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink
                    size={15}
                    strokeWidth={2}
                    absoluteStrokeWidth
                    aria-hidden="true"
                  />
                  <span>{PT_BR.openLinkButton}</span>
                </a>
              </div>
            </div>
          </div>
        )
      })}
    </article>
  )
}
