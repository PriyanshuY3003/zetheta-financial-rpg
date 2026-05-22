'use client'
// src/app/page.tsx
// Root landing page — marketing/hero screen for unauthenticated users
// Authenticated users are redirected to /game by middleware.ts

import { useEffect, useState } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { motion } from 'framer-motion'

const FEATURES = [
  { icon: '⚔️', title: 'RPG Quests',          desc: 'Complete branching financial scenarios as an adventurer. Every choice teaches a real-world money concept.' },
  { icon: '💰', title: 'Budget Mini-Game',      desc: 'Master the 50/30/20 rule by allocating income across 10 categories in timed, scored challenges.' },
  { icon: '📈', title: 'Investing Simulator',   desc: 'Build a portfolio from 8 real asset classes and run a 20-year Monte Carlo simulation — no real money at risk.' },
  { icon: '🧠', title: 'Adaptive Difficulty',   desc: 'The AI engine tracks your success rate and adjusts from Beginner to Master difficulty automatically.' },
  { icon: '🏅', title: 'Certifications',        desc: 'Earn Bronze, Silver, and Gold certificates in Budgeting, Investing, Credit, and Tax — shareable credentials.' },
  { icon: '📊', title: 'Progress Dashboard',    desc: 'Track XP trends, quest scores, mini-game history, and your cohort leaderboard rank over time.' },
]

const WORLDS = [
  { icon: '🏘️', name: 'Budget Village',  color: '#4CAF50', level: 1  },
  { icon: '🌲', name: 'Savings Forest',   color: '#2196F3', level: 5  },
  { icon: '🏙️', name: 'Investment City', color: '#9C27B0', level: 10 },
  { icon: '🏰', name: 'Credit Castle',   color: '#FF9800', level: 15 },
  { icon: '🗼', name: 'Tax Tower',        color: '#F44336', level: 20 },
]

export default function LandingPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  // Redirect authenticated users straight to the game
  useEffect(() => {
    if (status === 'authenticated') router.replace('/game')
  }, [status, router])

  if (status === 'loading' || status === 'authenticated') {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-amber-400 text-2xl animate-pulse font-display">Loading realm...</div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">

      {/* ── Hero ─────────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden px-6 pt-20 pb-32 text-center">
        {/* Ambient glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[400px] bg-amber-400/6 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-blue-500/5 rounded-full blur-3xl" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="relative z-10 max-w-3xl mx-auto"
        >
          <div className="text-7xl mb-6">⚔️</div>
          <h1 className="font-display text-5xl md:text-6xl font-bold text-amber-400 mb-4 leading-tight">
            Zetheta<br />Financial RPG
          </h1>
          <p className="text-xl text-slate-300 mb-4 leading-relaxed max-w-2xl mx-auto">
            Master personal finance through epic quests, real-world mini-games, and adaptive challenges.
            <span className="text-amber-400 font-semibold"> Zero risk. Maximum learning.</span>
          </p>
          <p className="text-slate-500 text-sm mb-10">
            For students and young adults ready to level up their financial literacy
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/register"
              className="rpg-btn-primary text-lg px-8 py-4 inline-flex items-center justify-center gap-2">
              🗺️ Start Your Quest — Free
            </Link>
            <Link href="/login"
              className="rpg-btn-secondary text-lg px-8 py-4 inline-flex items-center justify-center gap-2">
              Sign In
            </Link>
          </div>

          {/* Social proof */}
          <div className="flex items-center justify-center gap-6 mt-10 text-sm text-slate-500">
            <span>📜 14 quests</span>
            <span>🌍 5 worlds</span>
            <span>🏅 40 achievements</span>
            <span>🎮 Free forever</span>
          </div>
        </motion.div>
      </section>

      {/* ── World Preview ─────────────────────────────────────────────────────── */}
      <section className="px-6 pb-20 max-w-4xl mx-auto">
        <h2 className="font-display text-2xl font-bold text-center text-white mb-2">5 Financial Worlds to Conquer</h2>
        <p className="text-slate-400 text-center text-sm mb-8">Unlock worlds by levelling up. Each world teaches a core money skill.</p>

        <div className="grid grid-cols-5 gap-3">
          {WORLDS.map((world, i) => (
            <motion.div
              key={world.name}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className="rpg-card p-4 text-center"
              style={{ borderColor: `${world.color}30` }}
            >
              <div className="text-3xl mb-2">{world.icon}</div>
              <div className="text-xs font-bold text-white leading-tight">{world.name}</div>
              <div className="text-xs mt-1 px-2 py-0.5 rounded-full inline-block"
                style={{ background: `${world.color}20`, color: world.color }}>
                Lv.{world.level}+
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── Features ─────────────────────────────────────────────────────────── */}
      <section className="px-6 pb-20 max-w-5xl mx-auto">
        <h2 className="font-display text-2xl font-bold text-center text-white mb-2">How It Works</h2>
        <p className="text-slate-400 text-center text-sm mb-10">Game mechanics designed around proven financial education research</p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.07 }}
              className="rpg-card p-5 space-y-2"
            >
              <div className="text-3xl">{f.icon}</div>
              <h3 className="font-bold text-white">{f.title}</h3>
              <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* ── CTA Footer ────────────────────────────────────────────────────────── */}
      <section className="px-6 py-20 text-center border-t border-slate-800">
        <h2 className="font-display text-3xl font-bold text-amber-400 mb-4">Ready to become financially legendary?</h2>
        <p className="text-slate-400 mb-8">Create your hero and start earning certifications today.</p>
        <Link href="/register" className="rpg-btn-primary text-lg px-10 py-4 inline-flex items-center gap-2">
          ⚔️ Create Your Hero — Free
        </Link>
        <p className="text-slate-600 text-xs mt-6">No credit card · No time limit · Real financial knowledge</p>
      </section>

    </div>
  )
}
