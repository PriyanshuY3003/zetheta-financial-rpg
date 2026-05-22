'use client'
// src/components/layout/Sidebar.tsx
// Collapsible sidebar — shows world navigation, character quick-stats, and mini-game shortcuts

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useGameStore } from '../../store/gameStore'
import { WORLDS, levelFromXP, levelProgress, formatGold, DIFFICULTY_LABELS, DIFFICULTY_COLORS } from '../../lib/gameUtils'
import { ProgressBar } from '../ui/ProgressBar'
import { xpForLevel } from '../../lib/gameUtils'

interface SidebarProps {
  defaultOpen?: boolean
}

const NAV_ITEMS = [
  { href: '/game',                     icon: '🗺️', label: 'World Map'      },
  { href: '/game/minigame/budgeting',  icon: '💰', label: 'Budget Game'    },
  { href: '/game/minigame/investing',  icon: '📈', label: 'Invest Game'    },
  { href: '/dashboard',                icon: '📊', label: 'My Dashboard'   },
  { href: '/dashboard/analytics',      icon: '🏫', label: 'Analytics'      },
]

export function Sidebar({ defaultOpen = true }: SidebarProps) {
  const [open, setOpen] = useState(defaultOpen)
  const pathname = usePathname()
  const character     = useGameStore(s => s.character)
  const currentWorld  = useGameStore(s => s.currentWorld)
  const setWorld      = useGameStore(s => s.setWorld)

  const level    = character ? levelFromXP(character.xp) : 1
  const progress = character ? levelProgress(character.xp) : 0
  const xpNext   = character ? xpForLevel(level + 1) - character.xp : 0

  return (
    <>
      {/* Toggle button (always visible) */}
      <button
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Close sidebar' : 'Open sidebar'}
        className="fixed left-0 top-1/2 -translate-y-1/2 z-50 bg-slate-800 hover:bg-slate-700
                   border border-slate-700 rounded-r-xl px-1.5 py-3 text-slate-400 hover:text-white
                   transition-all duration-200"
        style={{ left: open ? '240px' : '0px' }}
      >
        <svg className={`w-4 h-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/>
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.aside
            initial={{ x: -260 }}
            animate={{ x: 0 }}
            exit={{ x: -260 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed left-0 top-0 h-screen w-60 bg-slate-900 border-r border-slate-800
                       z-40 flex flex-col overflow-hidden"
          >
            {/* Logo */}
            <div className="px-5 pt-5 pb-4 border-b border-slate-800">
              <Link href="/" className="flex items-center gap-2">
                <span className="text-2xl">⚔️</span>
                <span className="font-display font-bold text-amber-400 text-lg">Zetheta RPG</span>
              </Link>
            </div>

            {/* Character quick-stats */}
            {character && (
              <div className="px-4 py-3 border-b border-slate-800 space-y-2">
                <div className="flex items-center gap-2">
                  <div className="w-9 h-9 rounded-full bg-amber-400/15 flex items-center justify-center text-lg">🧙</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-semibold truncate">{character.name}</div>
                    <div className="text-slate-500 text-xs">Lv.{level} · {formatGold(character.gold)}</div>
                  </div>
                </div>
                <ProgressBar
                  value={progress} max={100}
                  label={`XP — ${xpNext.toLocaleString()} to Lv.${level + 1}`}
                  color="#3b82f6" height="xs"
                />
                <div className="text-xs px-2 py-0.5 rounded-full inline-block"
                  style={{
                    background: `${DIFFICULTY_COLORS[character.currentDifficulty]}20`,
                    color: DIFFICULTY_COLORS[character.currentDifficulty],
                  }}>
                  {DIFFICULTY_LABELS[character.currentDifficulty]} mode
                </div>
              </div>
            )}

            {/* Main navigation */}
            <nav className="px-3 py-3 space-y-1 border-b border-slate-800">
              {NAV_ITEMS.map(({ href, icon, label }) => {
                const active = pathname === href || pathname.startsWith(href + '/')
                return (
                  <Link key={href} href={href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-all
                      ${active
                        ? 'bg-amber-400/15 text-amber-400 font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                    <span className="text-base">{icon}</span>
                    {label}
                  </Link>
                )
              })}
            </nav>

            {/* World selector */}
            <div className="px-3 py-3 flex-1 overflow-y-auto">
              <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider px-2 mb-2">Worlds</div>
              <div className="space-y-1">
                {WORLDS.map(world => {
                  const unlocked = (character?.level ?? 1) >= world.minLevel
                  const isActive = currentWorld === world.id
                  return (
                    <button
                      key={world.id}
                      onClick={() => unlocked && setWorld(world.id)}
                      disabled={!unlocked}
                      className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm text-left transition-all
                        ${isActive ? 'text-slate-900 font-semibold' : ''}
                        ${unlocked && !isActive ? 'text-slate-400 hover:text-white hover:bg-slate-800' : ''}
                        ${!unlocked ? 'text-slate-600 cursor-not-allowed' : ''}`}
                      style={isActive ? { backgroundColor: world.color } : {}}
                    >
                      <span>{world.icon}</span>
                      <span className="flex-1 truncate">{world.label}</span>
                      {!unlocked && (
                        <span className="text-xs text-slate-600">Lv.{world.minLevel}</span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Bottom links */}
            <div className="px-3 py-3 border-t border-slate-800">
              <Link href="https://docs.claude.ai" target="_blank"
                className="flex items-center gap-2 px-3 py-2 text-xs text-slate-500 hover:text-slate-300 transition-colors rounded-lg hover:bg-slate-800">
                <span>📖</span> Financial Glossary
              </Link>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  )
}
