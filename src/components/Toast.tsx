import { useEffect } from 'react'
import { CheckCircle, WarningCircle, X } from '@phosphor-icons/react'

export interface ToastProps {
  message: string | null
  variant?: 'success' | 'error'
  onClose: () => void
  durationMs?: number
}

export function Toast({ message, variant = 'success', onClose, durationMs = 4000 }: ToastProps) {
  useEffect(() => {
    if (!message) return
    const timer = window.setTimeout(onClose, durationMs)
    return () => window.clearTimeout(timer)
  }, [message, durationMs, onClose])

  if (!message) return null

  return (
    <div
      role="status"
      aria-live="polite"
      className={`app-toast app-toast-${variant} a4-print-hide`}
    >
      {variant === 'success' ? (
        <CheckCircle size={16} aria-hidden="true" />
      ) : (
        <WarningCircle size={16} aria-hidden="true" />
      )}
      <span className="app-toast-message">{message}</span>
      <button
        type="button"
        className="app-toast-close"
        aria-label="Fechar notificação"
        onClick={onClose}
      >
        <X size={14} aria-hidden="true" />
      </button>
    </div>
  )
}
