'use client'
// src/components/ui/ProgressBar.tsx
// Animated XP / stat progress bars

import { motion } from 'framer-motion'
import { clsx } from 'clsx'

interface ProgressBarProps {
  value: number           // 0–100
  max?: number
  label?: string
  sublabel?: string
  color?: string
  height?: 'xs' | 'sm' | 'md'
  showPercent?: boolean
  animated?: boolean
  className?: string
}

const heightMap = { xs: 'h-1.5', sm: 'h-2.5', md: 'h-4' }

export function ProgressBar({
  value, max = 100, label, sublabel, color = '#f59e0b',
  height = 'sm', showPercent = false, animated = true, className,
}: ProgressBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))

  return (
    <div className={clsx('space-y-1', className)}>
      {(label || showPercent) && (
        <div className="flex justify-between text-xs">
          <span className="text-slate-400">{label}</span>
          {showPercent && <span className="text-slate-300 font-mono">{pct.toFixed(0)}%</span>}
        </div>
      )}
      <div className={clsx('bg-slate-700 rounded-full overflow-hidden', heightMap[height])}>
        {animated ? (
          <motion.div
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        ) : (
          <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: color }} />
        )}
      </div>
      {sublabel && <p className="text-slate-500 text-xs">{sublabel}</p>}
    </div>
  )
}

// ── XP Bar (special variant with gradient + level markers) ────────────────────
interface XPBarProps {
  currentXP: number
  xpForCurrentLevel: number
  xpForNextLevel: number
  level: number
}

export function XPBar({ currentXP, xpForCurrentLevel, xpForNextLevel, level }: XPBarProps) {
  const progress = xpForNextLevel > xpForCurrentLevel
    ? ((currentXP - xpForCurrentLevel) / (xpForNextLevel - xpForCurrentLevel)) * 100
    : 100
  const xpNeeded = Math.max(0, xpForNextLevel - currentXP)

  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="text-slate-400">Level {level} → {level + 1}</span>
        <span className="text-slate-300 font-mono">{xpNeeded.toLocaleString()} XP to go</span>
      </div>
      <div className="h-3 bg-slate-700 rounded-full overflow-hidden relative">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #1d4ed8, #3b82f6, #93c5fd)' }}
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
        />
        {/* Shimmer overlay */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.08) 50%, transparent 100%)',
            backgroundSize: '200% auto',
            animation: 'shimmer 2s linear infinite',
          }}
        />
      </div>
      <div className="flex justify-between text-xs text-slate-600">
        <span>{currentXP.toLocaleString()} XP</span>
        <span>{xpForNextLevel.toLocaleString()} XP</span>
      </div>
    </div>
  )
}

// ── Stat Bar (RPG stat display row) ───────────────────────────────────────────
interface StatBarProps {
  label: string
  value: number
  max?: number
  displayValue?: string
  color?: string
}

export function StatBar({ label, value, max = 100, displayValue, color = '#f59e0b' }: StatBarProps) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-200 font-mono">{displayValue ?? value}</span>
      </div>
      <ProgressBar value={value} max={max} color={color} height="xs" animated />
    </div>
  )
}

// ── Card Component ─────────────────────────────────────────────────────────────
interface CardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
  glow?: string  // CSS color for glow border
}

export function Card({ children, className, hover = false, glow }: CardProps) {
  return (
    <div
      className={clsx(
        'rpg-card p-5',
        hover && 'rpg-card-hover cursor-pointer',
        className
      )}
      style={glow ? { borderColor: `${glow}40`, boxShadow: `0 0 20px ${glow}10` } : undefined}
    >
      {children}
    </div>
  )
}
