'use client'
// src/app/dashboard/page.tsx
// Part 7: Student progress dashboard with Recharts visualizations

import { useEffect, useState } from 'react'
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts'
import { motion } from 'framer-motion'
import CharacterStats from '../../components/game/CharacterStats'
import { formatUSD, formatPct, WORLDS, getWorldMeta } from '../../lib/gameUtils'
import { getAllAchievements } from '../../lib/achievementEngine'
import type { Character } from '../../types/user'

interface AnalyticsData {
  timeSeries: { date: string; xpGained: number; questsCompleted: number; gamesPlayed: number }[]
}

interface ProfileData {
  character: Character & {
    questCompletions: { questId: string; score: number; completedAt: string; xpEarned: number }[]
    achievements: { achievementId: string; achievement: { name: string; iconPath: string; tier: string }; unlockedAt: string }[]
  }
}

export default function DashboardPage() {
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null)
  const [cohort, setCohort] = useState<unknown | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('/api/users').then(r => r.json()),
      fetch('/api/analytics?type=user&days=30').then(r => r.json()),
      fetch('/api/analytics?type=cohort').then(r => r.json()),
    ]).then(([p, a, c]) => {
      setProfile(p)
      setAnalytics(a)
      setCohort(c)
      setLoading(false)
    })
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-amber-400 text-xl animate-pulse">Loading your stats...</div>
      </div>
    )
  }

  if (!profile?.character) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="text-slate-400">No character found. <a href="/game" className="text-amber-400 underline">Start your journey</a></div>
      </div>
    )
  }

  const { character } = profile
  const allAchievements = getAllAchievements()
  const unlockedIds = new Set(profile.character.achievements.map(a => a.achievementId))

  // World completion status
  const worldCompletion = WORLDS.map(world => {
    const worldQuests = profile.character.questCompletions.filter(qc =>
      qc.questId.startsWith(world.id.toUpperCase().replace('_', '_').split('_')[0][0] + '_')
    )
    return {
      ...world,
      completed: worldQuests.length,
      avgScore: worldQuests.length
        ? worldQuests.reduce((s, q) => s + q.score, 0) / worldQuests.length
        : 0,
    }
  })

  return (
    <div className="min-h-screen bg-slate-900 text-white p-6">
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Page header */}
        <div>
          <h1 className="text-3xl font-bold">📊 Your Dashboard</h1>
          <p className="text-slate-400 text-sm mt-1">Track your financial literacy journey</p>
        </div>

        {/* Top grid: Character stats + KPI cards */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-1">
            <CharacterStats character={character} />
          </div>
          <div className="lg:col-span-2 grid grid-cols-2 gap-4">
            {[
              { label: 'Total XP',        value: character.xp.toLocaleString(),                           sub: `Level ${character.level}`,                icon: '⭐' },
              { label: 'Gold Earned',     value: character.gold.toLocaleString() + ' 🪙',                 sub: 'In-game currency',                        icon: '💰' },
              { label: 'Quests Done',     value: profile.character.questCompletions.length.toString(),    sub: 'Total completed',                         icon: '📜' },
              { label: 'Achievements',    value: `${profile.character.achievements.length}/${allAchievements.length}`, sub: 'Badges earned',              icon: '🏅' },
              { label: 'Avg Quest Score', value: profile.character.questCompletions.length
                ? formatPct(profile.character.questCompletions.reduce((s, q) => s + q.score, 0) / profile.character.questCompletions.length)
                : '—',                                                                                     sub: 'Accuracy rate',                           icon: '🎯' },
              { label: 'Current Mode',    value: character.currentDifficulty,                             sub: 'Adaptive difficulty',                     icon: '🧠' },
            ].map(({ label, value, sub, icon }) => (
              <motion.div
                key={label}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-800 rounded-xl p-4"
              >
                <div className="text-2xl mb-1">{icon}</div>
                <div className="text-slate-400 text-xs uppercase tracking-wide">{label}</div>
                <div className="text-white font-bold text-xl mt-1">{value}</div>
                <div className="text-slate-500 text-xs">{sub}</div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* XP progress chart */}
        {analytics && analytics.timeSeries.length > 0 && (
          <div className="bg-slate-800 rounded-2xl p-5">
            <h2 className="text-white font-bold mb-4">XP Earned — Last 30 Days</h2>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={analytics.timeSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={d => d.slice(5)} />
                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                  labelStyle={{ color: '#f1f5f9' }}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
                <Line type="monotone" dataKey="xpGained" stroke="#f59e0b" strokeWidth={2} dot={false} name="XP Gained" />
                <Line type="monotone" dataKey="questsCompleted" stroke="#3b82f6" strokeWidth={2} dot={false} name="Quests" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* World progress */}
        <div className="bg-slate-800 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4">World Progress</h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {worldCompletion.map(world => (
              <div key={world.id} className="bg-slate-700 rounded-xl p-3 text-center">
                <div className="text-2xl mb-1">{world.icon}</div>
                <div className="text-xs text-slate-400 mb-2">{world.label}</div>
                <div className={`text-sm font-bold ${character.level >= world.minLevel ? 'text-white' : 'text-slate-500'}`}>
                  {character.level >= world.minLevel ? `${world.completed} quests` : `Lv.${world.minLevel} required`}
                </div>
                {world.avgScore > 0 && (
                  <div className="text-xs text-amber-400 mt-1">{formatPct(world.avgScore)} avg</div>
                )}
                <div className="h-1.5 bg-slate-600 rounded-full mt-2 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.min(100, character.level >= world.minLevel ? 50 : 0)}%`, backgroundColor: world.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Achievements grid */}
        <div className="bg-slate-800 rounded-2xl p-5">
          <h2 className="text-white font-bold mb-4">Achievements & Certifications</h2>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-3">
            {allAchievements.map(achievement => {
              const unlocked = unlockedIds.has(achievement.id)
              return (
                <div
                  key={achievement.id}
                  title={`${achievement.name}: ${achievement.description}`}
                  className={`aspect-square rounded-xl flex items-center justify-center text-2xl
                    transition-all cursor-help
                    ${unlocked
                      ? achievement.tier === 'GOLD' ? 'bg-amber-400/20 border-2 border-amber-400'
                        : achievement.tier === 'SILVER' ? 'bg-slate-400/20 border-2 border-slate-400'
                        : 'bg-orange-600/20 border-2 border-orange-600'
                      : 'bg-slate-700 border border-slate-600 opacity-40 grayscale'}`}
                >
                  {unlocked ? '🏅' : '🔒'}
                </div>
              )
            })}
          </div>
          <p className="text-slate-500 text-xs mt-3">Hover badges to see unlock conditions</p>
        </div>

      </div>
    </div>
  )
}
