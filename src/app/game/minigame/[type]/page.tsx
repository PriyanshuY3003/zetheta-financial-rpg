'use client'
// src/app/game/minigame/[type]/page.tsx
// Part 4: Mini-game router — routes to BudgetGame or InvestGame

import { useParams, useRouter } from 'next/navigation'
import { useState } from 'react'
import BudgetGame from '../../../../components/game/BudgetGame'
import InvestGame from '../../../../components/game/InvestGame'
import type { BudgetGameResult, InvestGameResult } from '../../../../types/quest'

// Sample budget scenario using BLS Consumer Expenditure Survey data
// Source: https://www.bls.gov/cex/
const SAMPLE_BUDGET_SCENARIO = {
  id: 'BV_SCENARIO_001',
  name: 'Recent Graduate — First Apartment',
  monthlyNetIncome: 2800,
  difficulty: 'BEGINNER',
  categories: [
    { id: 'rent',       name: 'Rent',             type: 'need' as const, suggestedAmount: 900,  minAmount: 700,  maxAmount: 1400, description: 'Monthly rent payment' },
    { id: 'groceries',  name: 'Groceries',        type: 'need' as const, suggestedAmount: 250,  minAmount: 150,  maxAmount: 500,  description: 'Food and household supplies' },
    { id: 'utilities',  name: 'Utilities',        type: 'need' as const, suggestedAmount: 100,  minAmount: 50,   maxAmount: 200,  description: 'Electricity, water, internet' },
    { id: 'transport',  name: 'Transportation',   type: 'need' as const, suggestedAmount: 150,  minAmount: 0,    maxAmount: 400,  description: 'Gas, insurance, or transit pass' },
    { id: 'dining',     name: 'Dining Out',       type: 'want' as const, suggestedAmount: 200,  minAmount: 0,    maxAmount: 500,  description: 'Restaurants and coffee shops' },
    { id: 'entertain',  name: 'Entertainment',    type: 'want' as const, suggestedAmount: 100,  minAmount: 0,    maxAmount: 300,  description: 'Streaming, games, events' },
    { id: 'clothing',   name: 'Clothing',         type: 'want' as const, suggestedAmount: 100,  minAmount: 0,    maxAmount: 300,  description: 'Apparel and accessories' },
    { id: 'savings',    name: 'Emergency Fund',   type: 'savings' as const, suggestedAmount: 400, minAmount: 0, maxAmount: 700,  description: 'Building 3-6 month emergency fund' },
    { id: 'retirement', name: 'Retirement (IRA)', type: 'savings' as const, suggestedAmount: 160, minAmount: 0, maxAmount: 400,  description: 'Roth IRA contributions' },
  ],
}

type ResultType = BudgetGameResult | InvestGameResult | null

export default function MiniGamePage() {
  const params = useParams()
  const router = useRouter()
  const gameType = params.type as string
  const [completed, setCompleted] = useState(false)
  const [result, setResult] = useState<ResultType>(null)

  const handleComplete = async (gameResult: ResultType) => {
    setResult(gameResult)
    setCompleted(true)

    // Submit score to API
    await fetch('/api/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        xpGained: Math.round(((gameResult as BudgetGameResult)?.score ?? 0) * 150),
        goldGained: Math.round(((gameResult as BudgetGameResult)?.score ?? 0) * 50),
      }),
    })
  }

  const score = (result as BudgetGameResult)?.score ?? 0

  return (
    <div className="min-h-screen bg-slate-900 text-white py-8 px-4">
      {!completed ? (
        <>
          {gameType === 'budgeting' && (
            <BudgetGame
              scenario={SAMPLE_BUDGET_SCENARIO}
              onComplete={handleComplete}
            />
          )}
          {gameType === 'investing' && (
            <InvestGame onComplete={handleComplete} />
          )}
          {gameType !== 'budgeting' && gameType !== 'investing' && (
            <div className="text-center text-slate-400">
              <p>Unknown mini-game type: {gameType}</p>
              <button onClick={() => router.push('/game')} className="mt-4 text-amber-400 underline">← Back to game</button>
            </div>
          )}
        </>
      ) : (
        <div className="max-w-md mx-auto bg-slate-800 rounded-2xl p-8 text-center space-y-5">
          <div className="text-5xl">{score >= 0.9 ? '🏆' : score >= 0.7 ? '⭐' : '📊'}</div>
          <h2 className="text-2xl font-bold">Mini-Game Complete!</h2>
          <div className="text-5xl font-bold text-amber-400">{Math.round(score * 100)}%</div>
          <div className="bg-slate-700 rounded-xl p-4 text-sm text-slate-300 space-y-1">
            {gameType === 'budgeting' && (result as BudgetGameResult)?.feedback?.map((f, i) => (
              <p key={i}>{f}</p>
            ))}
          </div>
          <div className="space-y-2">
            <button
              onClick={() => { setCompleted(false); setResult(null) }}
              className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-3 rounded-xl transition-colors"
            >
              Play Again
            </button>
            <button
              onClick={() => router.push('/game')}
              className="w-full bg-slate-700 hover:bg-slate-600 text-slate-300 py-3 rounded-xl text-sm transition-colors"
            >
              Back to World Map
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
