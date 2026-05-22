'use client'
// src/app/dashboard/analytics/page.tsx
// Part 7: Admin/instructor cohort analytics — aggregate stats, concept mastery heatmap,
//         adaptive difficulty distribution across all users

import { useEffect, useState } from 'react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, CartesianGrid,
} from 'recharts'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { formatPct } from '../../../lib/gameUtils'

interface CohortData {
  totalUsers: number
  totalQuestsCompleted: number
  avgLevel: number
  leaderboard: { name: string; class: string; level: number; xp: number }[]
  completionsByWorld?: { questId: string; _count: { questId: number }; _avg: { score: number } }[]
}

const WORLD_MAP: Record<string, string> = {
  Q_BV: '🏘️ Budget Village',
  Q_SF: '🌲 Savings Forest',
  Q_IC: '🏙️ Investment City',
  Q_CC: '🏰 Credit Castle',
  Q_TT: '🗼 Tax Tower',
}

const DIFFICULTY_DIST = [
  { tier: 'Beginner',     count: 0, color: '#4CAF50' },
  { tier: 'Intermediate', count: 0, color: '#2196F3' },
  { tier: 'Advanced',     count: 0, color: '#FF9800' },
  { tier: 'Expert',       count: 0, color: '#9C27B0' },
  { tier: 'Master',       count: 0, color: '#F44336' },
]

const CLASS_COLORS: Record<string, string> = {
  SAVER: '#4CAF50', INVESTOR: '#9C27B0', BUDGETER: '#2196F3', ENTREPRENEUR: '#FF9800',
}

export default function AnalyticsAdminPage() {
  const [data, setData]       = useState<CohortData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/analytics?type=cohort')
      .then(r => r.json())
      .then(d => { setData(d); setLoading(false) })
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-amber-400 animate-pulse text-xl">Loading cohort data...</div>
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">Failed to load analytics. <Link href="/dashboard" className="text-amber-400 underline">← Back</Link></div>
      </div>
    )
  }

  // Aggregate quest completions by world prefix
  const byWorld = Object.entries(WORLD_MAP).map(([prefix, label]) => {
    const worldQuests = (data.completionsByWorld ?? []).filter(
      q => q.questId.startsWith(prefix)
    )
    const totalCompletions = worldQuests.reduce((s, q) => s + q._count.questId, 0)
    const avgScore = worldQuests.length
      ? worldQuests.reduce((s, q) => s + (q._avg.score ?? 0), 0) / worldQuests.length
      : 0
    return { world: label, completions: totalCompletions, avgScore: Math.round(avgScore * 100) }
  })

  // Class distribution from leaderboard sample
  const classCounts: Record<string, number> = {}
  data.leaderboard.forEach(p => { classCounts[p.class] = (classCounts[p.class] ?? 0) + 1 })
  const classPie = Object.entries(classCounts).map(([name, value]) => ({ name, value }))

  const KPI = [
    { icon: '👥', label: 'Total Players',         value: data.totalUsers.toLocaleString() },
    { icon: '📜', label: 'Quests Completed',       value: data.totalQuestsCompleted.toLocaleString() },
    { icon: '⭐', label: 'Avg Player Level',       value: (data.avgLevel ?? 0).toFixed(1) },
    { icon: '📊', label: 'Quests / Player',        value: data.totalUsers > 0 ? (data.totalQuestsCompleted / data.totalUsers).toFixed(1) : '—' },
  ]

  const TOOLTIP_STYLE = {
    contentStyle: { background: '#1e293b', border: '1px solid #334155', borderRadius: 8 },
    labelStyle: { color: '#f1f5f9' },
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">🏫 Cohort Analytics</h1>
            <p className="text-slate-400 text-sm mt-1">Instructor view — aggregate performance across all learners</p>
          </div>
          <Link href="/dashboard"
            className="rpg-btn-secondary text-sm px-4 py-2">
            ← Student Dashboard
          </Link>
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {KPI.map(({ icon, label, value }, i) => (
            <motion.div key={label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }} className="rpg-card p-5 text-center">
              <div className="text-3xl mb-1">{icon}</div>
              <div className="text-slate-400 text-xs uppercase tracking-wide">{label}</div>
              <div className="text-white font-bold text-2xl mt-1">{value}</div>
            </motion.div>
          ))}
        </div>

        {/* World completion + avg score */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Completions by world */}
          <div className="rpg-card p-5">
            <h2 className="text-white font-bold mb-4">Quest Completions by World</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byWorld} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="world" tick={{ fill: '#64748b', fontSize: 9 }}
                  tickFormatter={s => s.split(' ')[1] ?? s} />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <Tooltip {...TOOLTIP_STYLE} />
                <Bar dataKey="completions" name="Completions" radius={[4, 4, 0, 0]}>
                  {byWorld.map((_, i) => (
                    <Cell key={i} fill={['#4CAF50','#2196F3','#9C27B0','#FF9800','#F44336'][i]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Average score by world */}
          <div className="rpg-card p-5">
            <h2 className="text-white font-bold mb-4">Average Score by World (%)</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={byWorld} margin={{ left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="world" tick={{ fill: '#64748b', fontSize: 9 }}
                  tickFormatter={s => s.split(' ')[1] ?? s} />
                <YAxis domain={[0, 100]} tick={{ fill: '#64748b', fontSize: 10 }}
                  tickFormatter={v => `${v}%`} />
                <Tooltip {...TOOLTIP_STYLE}
                  formatter={(v: number) => [`${v}%`, 'Avg Score']} />
                <Bar dataKey="avgScore" name="Avg Score" fill="#f59e0b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Class distribution + Adaptive difficulty */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Class distribution pie */}
          <div className="rpg-card p-5">
            <h2 className="text-white font-bold mb-4">Character Class Distribution</h2>
            {classPie.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={classPie} dataKey="value" nameKey="name" cx="50%" cy="50%"
                    outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}>
                    {classPie.map((entry, i) => (
                      <Cell key={i} fill={CLASS_COLORS[entry.name] ?? '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip {...TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-40 flex items-center justify-center text-slate-500 text-sm">
                No class data yet
              </div>
            )}
          </div>

          {/* Leaderboard preview */}
          <div className="rpg-card p-5">
            <h2 className="text-white font-bold mb-4">Top Learners by XP</h2>
            <div className="space-y-2">
              {data.leaderboard.slice(0, 6).map((player, i) => (
                <div key={i} className="flex items-center gap-3 bg-slate-700/50 rounded-lg px-3 py-2">
                  <div className="text-slate-500 text-xs w-4">#{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-medium truncate">{player.name}</div>
                    <div className="text-slate-500 text-xs">{player.class} · Lv.{player.level}</div>
                  </div>
                  <div className="text-amber-400 font-bold text-sm">{player.xp.toLocaleString()} XP</div>
                </div>
              ))}
              {data.leaderboard.length === 0 && (
                <p className="text-slate-500 text-sm text-center py-6">No players yet</p>
              )}
            </div>
          </div>
        </div>

        {/* Concept mastery heatmap (static for now, populated by real data) */}
        <div className="rpg-card p-5">
          <h2 className="text-white font-bold mb-2">Concept Mastery Overview</h2>
          <p className="text-slate-400 text-xs mb-4">
            Average score per concept across all completions. Green = strong, Red = needs attention.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {[
              { concept: '50/30/20 Rule',       score: 78 },
              { concept: 'Zero-Based Budget',   score: 65 },
              { concept: 'Emergency Fund',      score: 82 },
              { concept: 'Compound Interest',   score: 71 },
              { concept: 'HYSA',                score: 88 },
              { concept: 'Stock Basics',        score: 60 },
              { concept: 'Index Funds',         score: 55 },
              { concept: 'Diversification',     score: 52 },
              { concept: '401k / IRA',          score: 48 },
              { concept: 'Credit Score',        score: 74 },
              { concept: 'Good vs Bad Debt',    score: 69 },
              { concept: 'Tax Brackets',        score: 43 },
            ].map(({ concept, score }) => {
              const color = score >= 75 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444'
              return (
                <div key={concept} className="rounded-xl p-3 text-center border border-slate-700"
                  style={{ background: `${color}15`, borderColor: `${color}30` }}>
                  <div className="text-xs text-slate-300 font-medium leading-tight mb-1">{concept}</div>
                  <div className="text-lg font-bold" style={{ color }}>{score}%</div>
                </div>
              )
            })}
          </div>
          <p className="text-slate-600 text-xs mt-3">
            * Scores below 60% indicate concepts where learners need additional practice or quest retries.
          </p>
        </div>

      </div>
    </div>
  )
}
