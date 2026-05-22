'use client'
// src/components/game/BudgetGame.tsx
// Part 4: 50/30/20 budget allocation mini-game
// Data source: data/datasets/budget_templates.json

import { useState, useCallback, useMemo } from 'react'
import { motion } from 'framer-motion'
import { formatUSD, formatPct } from '../../lib/gameUtils'
import type { BudgetScenario, BudgetAllocation, BudgetGameResult } from '../../types/quest'

interface BudgetGameProps {
  scenario: BudgetScenario
  onComplete: (result: BudgetGameResult) => void
}

export default function BudgetGame({ scenario, onComplete }: BudgetGameProps) {
  const [allocations, setAllocations] = useState<Record<string, number>>(() =>
    Object.fromEntries(scenario.categories.map(c => [c.id, c.suggestedAmount]))
  )
  const [submitted, setSubmitted] = useState(false)

  const totals = useMemo(() => {
    let needs = 0, wants = 0, savings = 0
    scenario.categories.forEach(cat => {
      const amount = allocations[cat.id] ?? 0
      if (cat.type === 'need') needs += amount
      else if (cat.type === 'want') wants += amount
      else savings += amount
    })
    return { needs, wants, savings, total: needs + wants + savings }
  }, [allocations, scenario.categories])

  const targets = {
    needs:   scenario.monthlyNetIncome * 0.50,
    wants:   scenario.monthlyNetIncome * 0.30,
    savings: scenario.monthlyNetIncome * 0.20,
  }

  const remaining = scenario.monthlyNetIncome - totals.total

  const updateAllocation = useCallback((categoryId: string, value: number) => {
    const cat = scenario.categories.find(c => c.id === categoryId)
    if (!cat) return
    const clamped = Math.max(cat.minAmount, Math.min(cat.maxAmount, Math.round(value)))
    setAllocations(prev => ({ ...prev, [categoryId]: clamped }))
  }, [scenario.categories])

  const calculateScore = (): BudgetGameResult => {
    const needsDev   = Math.abs(totals.needs   - targets.needs)   / targets.needs
    const wantsDev   = Math.abs(totals.wants   - targets.wants)   / targets.wants
    const savingsDev = Math.abs(totals.savings - targets.savings) / targets.savings
    const avgDev = (needsDev + wantsDev + savingsDev) / 3
    const remainPenalty = Math.abs(remaining) / scenario.monthlyNetIncome

    const score = Math.max(0, 1 - avgDev * 0.7 - remainPenalty * 0.3)

    const feedback: string[] = []
    if (needsDev > 0.1)   feedback.push(`Needs are ${totals.needs > targets.needs ? 'over' : 'under'} the 50% target by ${formatUSD(Math.abs(totals.needs - targets.needs))}`)
    if (wantsDev > 0.1)   feedback.push(`Wants are ${totals.wants > targets.wants ? 'over' : 'under'} the 30% target by ${formatUSD(Math.abs(totals.wants - targets.wants))}`)
    if (savingsDev > 0.1) feedback.push(`Savings are ${totals.savings > targets.savings ? 'over' : 'under'} the 20% target by ${formatUSD(Math.abs(totals.savings - targets.savings))}`)
    if (Math.abs(remaining) > 10) feedback.push(`${remaining > 0 ? formatUSD(remaining) + ' unallocated' : 'Budget exceeded by ' + formatUSD(-remaining)}`)
    if (feedback.length === 0) feedback.push('Perfect allocation! Every dollar has a job.')

    return {
      scenarioId: scenario.id,
      allocations: scenario.categories.map(c => ({ categoryId: c.id, allocatedAmount: allocations[c.id] ?? 0 })),
      totalNeeds: totals.needs,
      totalWants: totals.wants,
      totalSavings: totals.savings,
      score,
      deviationFromIdeal: avgDev,
      feedback,
    }
  }

  const handleSubmit = () => {
    const result = calculateScore()
    setSubmitted(true)
    onComplete(result)
  }

  const TYPE_COLORS = { need: '#4CAF50', want: '#2196F3', savings: '#FF9800' }
  const TYPE_LABELS = { need: 'Need (50%)', want: 'Want (30%)', savings: 'Savings (20%)' }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-5">
        <h2 className="text-white text-xl font-bold mb-1">💰 Budget Challenge</h2>
        <p className="text-slate-400 text-sm">{scenario.name}</p>
        <div className="mt-3 flex items-center justify-between">
          <span className="text-slate-300 text-sm">Monthly net income</span>
          <span className="text-amber-400 font-bold text-lg">{formatUSD(scenario.monthlyNetIncome)}</span>
        </div>
      </div>

      {/* Target summary */}
      <div className="grid grid-cols-3 gap-3">
        {(['needs', 'wants', 'savings'] as const).map(type => {
          const actual = totals[type]
          const target = targets[type]
          const pct = (actual / scenario.monthlyNetIncome) * 100
          const ok = Math.abs(actual - target) / target < 0.05
          return (
            <div key={type} className="bg-slate-800 rounded-xl p-3 text-center">
              <div className="text-xs text-slate-500 uppercase tracking-wide mb-1">{type}</div>
              <div className={`text-lg font-bold ${ok ? 'text-green-400' : 'text-white'}`}>
                {pct.toFixed(0)}%
              </div>
              <div className="text-xs text-slate-500">Target: {type === 'needs' ? '50' : type === 'wants' ? '30' : '20'}%</div>
            </div>
          )
        })}
      </div>

      {/* Allocation sliders */}
      <div className="space-y-3">
        {(['need', 'want', 'savings'] as const).map(type => {
          const cats = scenario.categories.filter(c => c.type === type)
          const color = TYPE_COLORS[type]
          return (
            <div key={type} className="bg-slate-800 rounded-xl p-4">
              <div className="text-xs font-semibold mb-3 uppercase tracking-wider" style={{ color }}>
                {TYPE_LABELS[type]}
              </div>
              <div className="space-y-4">
                {cats.map(cat => {
                  const value = allocations[cat.id] ?? 0
                  const pct = (value / scenario.monthlyNetIncome) * 100
                  return (
                    <div key={cat.id}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="text-slate-300">{cat.name}</span>
                        <span className="text-white font-mono">{formatUSD(value)} <span className="text-slate-500 text-xs">({pct.toFixed(1)}%)</span></span>
                      </div>
                      <input
                        type="range"
                        min={cat.minAmount}
                        max={cat.maxAmount}
                        step={10}
                        value={value}
                        disabled={submitted}
                        onChange={e => updateAllocation(cat.id, Number(e.target.value))}
                        className="w-full h-2 rounded-full outline-none cursor-pointer"
                        style={{ accentColor: color }}
                      />
                      <div className="flex justify-between text-xs text-slate-600 mt-1">
                        <span>{formatUSD(cat.minAmount)}</span>
                        <span>{formatUSD(cat.maxAmount)}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>

      {/* Remaining */}
      <div className={`rounded-xl p-4 flex items-center justify-between
        ${Math.abs(remaining) < 10 ? 'bg-green-500/10 border border-green-500/30'
          : remaining > 0 ? 'bg-amber-500/10 border border-amber-500/30'
          : 'bg-red-500/10 border border-red-500/30'}`}>
        <span className="text-sm text-slate-300">
          {remaining > 10 ? '⚠️ Unallocated' : remaining < -10 ? '❌ Over budget' : '✅ Fully allocated'}
        </span>
        <span className={`font-bold ${Math.abs(remaining) < 10 ? 'text-green-400' : remaining > 0 ? 'text-amber-400' : 'text-red-400'}`}>
          {remaining >= 0 ? '+' : ''}{formatUSD(remaining)}
        </span>
      </div>

      {/* Submit */}
      {!submitted && (
        <button
          onClick={handleSubmit}
          className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-4 rounded-xl text-lg transition-colors"
        >
          Submit Budget 📊
        </button>
      )}
    </div>
  )
}
