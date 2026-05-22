'use client'
// src/components/layout/Navbar.tsx
// Top navigation bar with XP display and user menu

import { useState } from 'react'
import Link from 'next/link'
import { signOut } from 'next-auth/react'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '../../store/gameStore'
import { levelFromXP, levelProgress, formatGold, DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '../../lib/gameUtils'
import { XPBar } from '../ui/ProgressBar'
import { xpForLevel } from '../../lib/gameUtils'

export function Navbar() {
  const character = useGameStore(s => s.character)
  const recentXPEvents = useGameStore(s => s.recentXPEvents)
  const [menuOpen, setMenuOpen] = useState(false)
  const [showXP, setShowXP] = useState(false)

  if (!character) return null

  const level = levelFromXP(character.xp)
  const progress = levelProgress(character.xp)
  const diffColor = DIFFICULTY_COLORS[character.currentDifficulty]

  return (
    <nav className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-sm border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center gap-4">

        {/* Logo */}
        <Link href="/game" className="flex items-center gap-2 mr-4 shrink-0">
          <span className="text-2xl">⚔️</span>
          <span className="font-display font-bold text-amber-400 hidden sm:block">Zetheta</span>
        </Link>

        {/* Nav links */}
        <div className="hidden md:flex items-center gap-1">
          {[
            { href: '/game',            label: '🗺️ World Map' },
            { href: '/game/minigame/budgeting', label: '💰 Budget' },
            { href: '/game/minigame/investing',  label: '📈 Invest' },
            { href: '/dashboard',       label: '📊 Dashboard' },
          ].map(({ href, label }) => (
            <Link key={href} href={href}
              className="px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-slate-800 transition-all">
              {label}
            </Link>
          ))}
        </div>

        <div className="flex-1" />

        {/* XP bar (desktop) */}
        <div className="hidden lg:block w-40 cursor-pointer" onClick={() => setShowXP(!showXP)}>
          <div className="flex justify-between text-xs text-slate-500 mb-0.5">
            <span>Lv.{level}</span>
            <span>{progress}%</span>
          </div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              style={{ background: 'linear-gradient(90deg, #1d4ed8, #60a5fa)', width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Gold */}
        <div className="hidden sm:flex items-center gap-1 bg-slate-800 rounded-lg px-3 py-1.5 text-sm">
          <span className="text-amber-400 font-bold">{character.gold.toLocaleString()}</span>
          <span className="text-slate-400">🪙</span>
        </div>

        {/* Difficulty badge */}
        <div className="hidden sm:block text-xs px-2 py-1 rounded-full font-semibold"
          style={{ background: `${diffColor}20`, color: diffColor }}>
          {DIFFICULTY_LABELS[character.currentDifficulty]}
        </div>

        {/* User menu */}
        <div className="relative">
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 rounded-xl px-3 py-1.5 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-amber-400/20 flex items-center justify-center text-sm">🧙</div>
            <span className="hidden sm:block text-sm text-white font-medium">{character.name}</span>
            <svg className="w-4 h-4 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7"/>
            </svg>
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                className="absolute right-0 top-full mt-2 w-48 rpg-card py-1 shadow-2xl"
              >
                {[
                  { href: '/dashboard',  label: '📊 Dashboard' },
                  { href: '/game',       label: '🗺️ World Map'  },
                ].map(({ href, label }) => (
                  <Link key={href} href={href}
                    onClick={() => setMenuOpen(false)}
                    className="block px-4 py-2 text-sm text-slate-300 hover:text-white hover:bg-slate-700 transition-colors">
                    {label}
                  </Link>
                ))}
                <div className="border-t border-slate-700 my-1" />
                <button
                  onClick={() => signOut({ callbackUrl: '/login' })}
                  className="w-full text-left px-4 py-2 text-sm text-red-400 hover:bg-slate-700 transition-colors"
                >
                  🚪 Sign Out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* XP floating events */}
      {recentXPEvents.map((event, i) => (
        <div key={i} className="fixed top-16 right-4 text-amber-400 font-bold text-sm animate-xp-float pointer-events-none z-50"
          style={{ animationDelay: `${i * 0.15}s` }}>
          +{event.finalXP} XP
        </div>
      ))}
    </nav>
  )
}
