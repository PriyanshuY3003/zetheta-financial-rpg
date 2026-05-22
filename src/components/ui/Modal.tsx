'use client'
// src/components/ui/Modal.tsx
import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { clsx } from 'clsx'

interface ModalProps {
  open: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
  closeOnBackdrop?: boolean
}

const sizeMap = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl' }

export function Modal({ open, onClose, title, children, size = 'md', closeOnBackdrop = true }: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  // Trap focus + close on Escape
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {/* Backdrop */}
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeOnBackdrop ? onClose : undefined}
          />
          {/* Panel */}
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? 'modal-title' : undefined}
            className={clsx('relative z-10 w-full rpg-card p-6', sizeMap[size])}
            initial={{ scale: 0.92, opacity: 0, y: 16 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.92, opacity: 0, y: 16 }}
            transition={{ type: 'spring', stiffness: 400, damping: 28 }}
          >
            {/* Header */}
            {title && (
              <div className="flex items-center justify-between mb-4">
                <h2 id="modal-title" className="text-lg font-bold text-white">{title}</h2>
                <button
                  onClick={onClose}
                  className="text-slate-400 hover:text-white transition-colors rounded-lg p-1"
                  aria-label="Close"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                  </svg>
                </button>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

// ─── Achievement Popup (special modal variant) ────────────────────────────────
interface AchievementPopupProps {
  open: boolean
  onClose: () => void
  achievementName: string
  achievementDescription: string
  tier: 'BRONZE' | 'SILVER' | 'GOLD'
  xpBonus: number
}

const TIER_COLORS = { BRONZE: '#CD7F32', SILVER: '#C0C0C0', GOLD: '#FFD700' }
const TIER_EMOJI  = { BRONZE: '🥉', SILVER: '🥈', GOLD: '🥇' }

export function AchievementPopup({ open, onClose, achievementName, achievementDescription, tier, xpBonus }: AchievementPopupProps) {
  useEffect(() => {
    if (!open) return
    const t = setTimeout(onClose, 5000)
    return () => clearTimeout(t)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed top-6 right-6 z-50 w-80"
          initial={{ opacity: 0, x: 40, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 40, scale: 0.9 }}
          transition={{ type: 'spring', stiffness: 350, damping: 25 }}
        >
          <div className="rpg-card p-5 border-2" style={{ borderColor: TIER_COLORS[tier] }}>
            <div className="flex items-start gap-3">
              <div className="text-4xl animate-badge-pop">{TIER_EMOJI[tier]}</div>
              <div className="flex-1">
                <div className="text-xs font-bold uppercase tracking-widest mb-1" style={{ color: TIER_COLORS[tier] }}>
                  Achievement Unlocked!
                </div>
                <div className="text-white font-bold">{achievementName}</div>
                <div className="text-slate-400 text-xs mt-0.5">{achievementDescription}</div>
                {xpBonus > 0 && (
                  <div className="text-amber-400 text-xs font-bold mt-1">+{xpBonus.toLocaleString()} XP bonus</div>
                )}
              </div>
              <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                </svg>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
