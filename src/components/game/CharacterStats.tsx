'use client'
// src/components/game/CharacterStats.tsx
// Part 2: Radar chart showing 5 financial stats + level/XP display

import { RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { motion } from 'framer-motion'
import { formatGold, levelTitle, levelProgress, xpToNextLevel, DIFFICULTY_COLORS, DIFFICULTY_LABELS } from '../../lib/gameUtils'
import type { Character } from '../../types/user'

interface CharacterStatsProps {
  character: Character
  compact?: boolean
}

export default function CharacterStats({ character, compact = false }: CharacterStatsProps) {
  const { stats, xp, level, gold, name, class: charClass, currentDifficulty } = character

  const radarData = [
    { stat: 'Savings',    value: stats.savingsRate,      fullMark: 100 },
    { stat: 'Invest IQ',  value: stats.investmentIQ,     fullMark: 100 },
    { stat: 'Discipline', value: stats.budgetDiscipline,  fullMark: 100 },
    { stat: 'Credit',     value: Math.round((stats.creditScore - 300) / 5.5), fullMark: 100 },
    { stat: 'Income',     value: stats.incomeGrowth,      fullMark: 100 },
  ]

  const progress = levelProgress(xp)
  const xpNeeded = xpToNextLevel(xp)
  const title = levelTitle(level)
  const diffColor = DIFFICULTY_COLORS[currentDifficulty]

  if (compact) {
    return (
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-white font-bold">{name}</p>
            <p className="text-slate-400 text-xs">{title} · {charClass}</p>
          </div>
          <div className="text-right">
            <p className="text-amber-400 font-bold">Lv.{level}</p>
            <p className="text-slate-400 text-xs">{formatGold(gold)}</p>
          </div>
        </div>
        <div>
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>XP Progress</span><span>{xpNeeded.toLocaleString()} to next level</span>
          </div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-slate-800 rounded-2xl p-6 space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">{name}</h2>
          <p className="text-slate-400 text-sm">{title}</p>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">{charClass}</span>
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: `${diffColor}20`, color: diffColor }}>
              {DIFFICULTY_LABELS[currentDifficulty]}
            </span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-3xl font-bold text-amber-400">Lv.{level}</div>
          <div className="text-slate-400 text-sm">{formatGold(gold)}</div>
        </div>
      </div>

      {/* XP Bar */}
      <div>
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          <span>{xp.toLocaleString()} XP total</span>
          <span>{xpNeeded.toLocaleString()} to Lv.{level + 1}</span>
        </div>
        <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-amber-500 to-amber-300 rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />
        </div>
        <p className="text-right text-xs text-slate-500 mt-1">{progress}%</p>
      </div>

      {/* Radar Chart */}
      <div>
        <h3 className="text-slate-400 text-xs font-medium uppercase tracking-wider mb-3">Financial Stats</h3>
        <ResponsiveContainer width="100%" height={220}>
          <RadarChart data={radarData}>
            <PolarGrid stroke="#334155" />
            <PolarAngleAxis dataKey="stat" tick={{ fill: '#94a3b8', fontSize: 11 }} />
            <Radar
              name="Stats"
              dataKey="value"
              stroke="#f59e0b"
              fill="#f59e0b"
              fillOpacity={0.25}
              strokeWidth={2}
            />
            <Tooltip
              contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
              labelStyle={{ color: '#f1f5f9' }}
              formatter={(value: number, name: string) => [`${value}/100`, name]}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>

      {/* Stat Rows */}
      <div className="space-y-2">
        {[
          { label: 'Savings Rate',       value: stats.savingsRate,      max: 100 },
          { label: 'Investment IQ',      value: stats.investmentIQ,     max: 100 },
          { label: 'Budget Discipline',  value: stats.budgetDiscipline,  max: 100 },
          { label: 'Credit Score',       value: stats.creditScore,      max: 850, display: stats.creditScore.toString() },
          { label: 'Income Growth',      value: stats.incomeGrowth,     max: 100 },
        ].map(({ label, value, max, display }) => (
          <div key={label}>
            <div className="flex justify-between text-xs mb-1">
              <span className="text-slate-400">{label}</span>
              <span className="text-slate-200 font-mono">{display ?? value}</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-400 rounded-full transition-all duration-500"
                style={{ width: `${(value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
