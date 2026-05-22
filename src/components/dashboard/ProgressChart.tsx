'use client'
// src/components/dashboard/ProgressChart.tsx
// Part 7: XP / quest progress line chart using Recharts

import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, Area, AreaChart,
} from 'recharts'

interface TimeSeriesPoint {
  date: string
  xpGained: number
  questsCompleted: number
  gamesPlayed: number
}

interface ProgressChartProps {
  data: TimeSeriesPoint[]
  metric?: 'xpGained' | 'questsCompleted' | 'gamesPlayed'
}

const TOOLTIP_STYLE = {
  contentStyle: { background: '#1e293b', border: '1px solid #334155', borderRadius: 8 },
  labelStyle: { color: '#f1f5f9', fontWeight: 600 },
}

export function XPProgressChart({ data }: { data: TimeSeriesPoint[] }) {
  return (
    <div className="rpg-card p-5">
      <h3 className="text-white font-bold mb-4 flex items-center gap-2">⭐ XP Progress — 30 Days</h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#f59e0b" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 10 }}
            tickFormatter={d => d.slice(5)} />
          <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [`${v.toLocaleString()} XP`, 'XP Gained']} />
          <Area type="monotone" dataKey="xpGained" stroke="#f59e0b" strokeWidth={2}
            fill="url(#xpGrad)" dot={false} name="XP Gained" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function QuestCompletionChart({ data }: { data: TimeSeriesPoint[] }) {
  // Aggregate by week
  const weekly: Record<string, number> = {}
  data.forEach(d => {
    const date = new Date(d.date)
    const weekStart = new Date(date)
    weekStart.setDate(date.getDate() - date.getDay())
    const key = weekStart.toISOString().slice(0, 10)
    weekly[key] = (weekly[key] ?? 0) + d.questsCompleted
  })
  const weeklyData = Object.entries(weekly).map(([week, count]) => ({ week: week.slice(5), count }))

  return (
    <div className="rpg-card p-5">
      <h3 className="text-white font-bold mb-4 flex items-center gap-2">📜 Quests Completed — Weekly</h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={weeklyData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="week" tick={{ fill: '#64748b', fontSize: 10 }} />
          <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
          <Tooltip {...TOOLTIP_STYLE} formatter={(v: number) => [v, 'Quests']} />
          <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Quests" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// src/components/dashboard/LeaderBoard.tsx
// Part 7: Top-10 leaderboard by XP

interface LeaderboardEntry {
  name: string
  class: string
  level: number
  xp: number
  avatarId: string
}

interface LeaderboardProps {
  entries: LeaderboardEntry[]
  currentUserName?: string
}

const CLASS_ICONS: Record<string, string> = {
  SAVER: '🛡️', INVESTOR: '🧙', BUDGETER: '⚔️', ENTREPRENEUR: '🏹',
}

export function Leaderboard({ entries, currentUserName }: LeaderboardProps) {
  const RANK_MEDALS: Record<number, string> = { 0: '🥇', 1: '🥈', 2: '🥉' }

  return (
    <div className="rpg-card p-5">
      <h3 className="text-white font-bold mb-4 flex items-center gap-2">🏆 Leaderboard</h3>
      <div className="space-y-2">
        {entries.map((entry, i) => {
          const isCurrentUser = entry.name === currentUserName
          return (
            <div
              key={i}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors
                ${isCurrentUser ? 'bg-amber-400/10 border border-amber-400/30' : 'bg-slate-700/50 hover:bg-slate-700'}`}
            >
              <div className="w-7 text-center font-bold text-sm">
                {RANK_MEDALS[i] ?? <span className="text-slate-500">#{i + 1}</span>}
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-lg">
                {CLASS_ICONS[entry.class] ?? '🧙'}
              </div>
              <div className="flex-1 min-w-0">
                <div className={`font-semibold text-sm truncate ${isCurrentUser ? 'text-amber-400' : 'text-white'}`}>
                  {entry.name} {isCurrentUser && '(you)'}
                </div>
                <div className="text-slate-500 text-xs">{entry.class} · Lv.{entry.level}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-amber-400 font-bold text-sm">{entry.xp.toLocaleString()}</div>
                <div className="text-slate-500 text-xs">XP</div>
              </div>
            </div>
          )
        })}
        {entries.length === 0 && (
          <p className="text-slate-500 text-sm text-center py-4">No players yet — be the first!</p>
        )}
      </div>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// src/components/dashboard/AchievementBadge.tsx
// Part 6: Individual achievement badge with tooltip

interface AchievementBadgeProps {
  id: string
  name: string
  description: string
  tier: 'BRONZE' | 'SILVER' | 'GOLD'
  isCertification: boolean
  unlocked: boolean
  unlockedAt?: string | null
  xpBonus: number
  size?: 'sm' | 'md' | 'lg'
}

const TIER_CONFIG = {
  GOLD:   { border: '#FFD700', bg: 'rgba(255,215,0,0.12)',   emoji: '🥇' },
  SILVER: { border: '#C0C0C0', bg: 'rgba(192,192,192,0.12)', emoji: '🥈' },
  BRONZE: { border: '#CD7F32', bg: 'rgba(205,127,50,0.12)',  emoji: '🥉' },
}

const SIZE_CONFIG = {
  sm: { outer: 'w-12 h-12', icon: 'text-xl', info: false },
  md: { outer: 'w-16 h-16', icon: 'text-2xl', info: true  },
  lg: { outer: 'w-24 h-24', icon: 'text-4xl', info: true  },
}

export function AchievementBadge({
  name, description, tier, isCertification, unlocked, unlockedAt, xpBonus, size = 'md',
}: AchievementBadgeProps) {
  const tc = TIER_CONFIG[tier]
  const sc = SIZE_CONFIG[size]

  return (
    <div
      className={`group relative flex flex-col items-center gap-2 ${!unlocked ? 'opacity-40 grayscale' : ''}`}
      title={`${name}: ${description}`}
    >
      {/* Badge circle */}
      <div
        className={`${sc.outer} rounded-full flex items-center justify-center border-2 transition-transform duration-200 ${unlocked ? 'group-hover:scale-110 cursor-help' : ''}`}
        style={unlocked ? { borderColor: tc.border, background: tc.bg } : { borderColor: '#334155', background: '#1e293b' }}
      >
        <span className={sc.icon}>{unlocked ? tc.emoji : '🔒'}</span>
        {isCertification && unlocked && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center text-xs">✓</div>
        )}
      </div>

      {/* Label (md+) */}
      {sc.info && (
        <div className="text-center max-w-20">
          <p className="text-xs font-semibold text-slate-300 leading-tight truncate">{name}</p>
          {xpBonus > 0 && unlocked && (
            <p className="text-xs text-amber-400">+{xpBonus} XP</p>
          )}
        </div>
      )}

      {/* Hover tooltip */}
      <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 w-48 rpg-card p-3 text-xs
        invisible group-hover:visible opacity-0 group-hover:opacity-100 transition-all duration-200 z-10 pointer-events-none">
        <p className="font-bold text-white mb-0.5">{name}</p>
        <p className="text-slate-400 leading-snug">{description}</p>
        {unlocked && unlockedAt && (
          <p className="text-slate-500 mt-1">Unlocked {new Date(unlockedAt).toLocaleDateString()}</p>
        )}
        {!unlocked && <p className="text-slate-500 mt-1 italic">Not yet earned</p>}
      </div>
    </div>
  )
}
