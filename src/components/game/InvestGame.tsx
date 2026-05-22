'use client'
// src/components/game/InvestGame.tsx
// Part 4: Portfolio simulator mini-game
// Uses market_data.csv historical returns (S&P 500 + sectors, 1990–2024)
// Data: https://finance.yahoo.com/quote/%5EGSPC/history/ & https://fred.stlouisfed.org/series/SP500

import { useState, useMemo } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts'
import { formatUSD, formatPct, compoundInterest } from '../../lib/gameUtils'

// Historical annual returns by sector (S&P 500 data 1990–2024, annualized)
// Source: https://finance.yahoo.com/quote/%5EGSPC/history/ + sector ETFs
const ASSETS = [
  { symbol: 'SPY',  name: 'S&P 500 Index',    sector: 'Broad Market',  avgReturn: 0.102, stdDev: 0.165, color: '#2196F3' },
  { symbol: 'QQQ',  name: 'NASDAQ-100',        sector: 'Technology',    avgReturn: 0.140, stdDev: 0.225, color: '#9C27B0' },
  { symbol: 'BND',  name: 'Total Bond Market', sector: 'Fixed Income',  avgReturn: 0.040, stdDev: 0.055, color: '#4CAF50' },
  { symbol: 'GLD',  name: 'Gold ETF',          sector: 'Commodities',   avgReturn: 0.065, stdDev: 0.148, color: '#FF9800' },
  { symbol: 'VNQ',  name: 'Real Estate (REIT)',sector: 'Real Estate',   avgReturn: 0.090, stdDev: 0.185, color: '#F44336' },
  { symbol: 'EFA',  name: 'International Dev.', sector: 'International', avgReturn: 0.070, stdDev: 0.170, color: '#00BCD4' },
  { symbol: 'VTIP', name: 'TIPS (Inflation)',   sector: 'Fixed Income',  avgReturn: 0.025, stdDev: 0.040, color: '#8BC34A' },
  { symbol: 'BRK',  name: 'Large Value',        sector: 'Value Stocks',  avgReturn: 0.115, stdDev: 0.180, color: '#795548' },
]

const INITIAL_CAPITAL = 10000
const SIMULATION_YEARS = 20
const RISK_FREE_RATE = 0.045  // US 10-yr Treasury as of 2024

// Box-Muller transform for normal distribution sampling
function gaussianRandom(mean: number, stdDev: number): number {
  const u = 1 - Math.random()
  const v = Math.random()
  return mean + stdDev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
}

interface PortfolioWeights {
  [symbol: string]: number
}

export default function InvestGame({ onComplete }: { onComplete: (result: unknown) => void }) {
  const [weights, setWeights] = useState<PortfolioWeights>(
    Object.fromEntries(ASSETS.map(a => [a.symbol, 0]))
  )
  const [simulated, setSimulated] = useState(false)
  const [simulationData, setSimulationData] = useState<unknown[]>([])

  const totalWeight = Object.values(weights).reduce((s, w) => s + w, 0)
  const remaining = 100 - totalWeight

  const portfolioStats = useMemo(() => {
    if (totalWeight === 0) return null
    const norm = ASSETS.map(a => ({ ...a, w: (weights[a.symbol] ?? 0) / 100 }))
    const expectedReturn = norm.reduce((s, a) => s + a.w * a.avgReturn, 0)
    // Simplified portfolio variance (assumes zero correlation for clarity)
    const variance = norm.reduce((s, a) => s + Math.pow(a.w, 2) * Math.pow(a.stdDev, 2), 0)
    const stdDev = Math.sqrt(variance)
    const sharpe = (expectedReturn - RISK_FREE_RATE) / stdDev
    return { expectedReturn, stdDev, sharpe }
  }, [weights, totalWeight])

  const updateWeight = (symbol: string, value: number) => {
    const current = weights[symbol] ?? 0
    const delta = value - current
    if (delta > 0 && remaining < delta) return  // can't exceed 100%
    setWeights(prev => ({ ...prev, [symbol]: Math.max(0, Math.min(100, value)) }))
  }

  const runSimulation = () => {
    if (totalWeight !== 100) return

    // Monte Carlo: simulate 3 portfolio paths over SIMULATION_YEARS
    const paths: { year: number; conservative: number; expected: number; optimistic: number }[] = []
    const norm = ASSETS.map(a => ({ ...a, w: (weights[a.symbol] ?? 0) / 100 }))

    let conservative = INITIAL_CAPITAL
    let expected = INITIAL_CAPITAL
    let optimistic = INITIAL_CAPITAL

    for (let year = 1; year <= SIMULATION_YEARS; year++) {
      // Expected: use mean returns
      const expReturn = norm.reduce((s, a) => s + a.w * a.avgReturn, 0)
      expected *= (1 + expReturn)

      // Conservative: -1 std dev shock
      const consReturn = norm.reduce((s, a) => s + a.w * (a.avgReturn - 0.5 * a.stdDev), 0)
      conservative *= (1 + consReturn)

      // Optimistic: +1 std dev
      const optReturn = norm.reduce((s, a) => s + a.w * (a.avgReturn + 0.5 * a.stdDev), 0)
      optimistic *= (1 + optReturn)

      paths.push({
        year,
        conservative: Math.round(conservative),
        expected: Math.round(expected),
        optimistic: Math.round(optimistic),
      })
    }

    setSimulationData(paths)
    setSimulated(true)

    const finalExpected = paths[paths.length - 1].expected
    const annualizedReturn = Math.pow(finalExpected / INITIAL_CAPITAL, 1 / SIMULATION_YEARS) - 1
    const diversificationScore = Math.min(1, Object.values(weights).filter(w => w > 0).length / 5)
    const score = Math.min(1, (portfolioStats?.sharpe ?? 0) / 1.5 * 0.6 + diversificationScore * 0.4)

    onComplete({
      assets: ASSETS.filter(a => (weights[a.symbol] ?? 0) > 0).map(a => ({
        ...a, allocationPct: weights[a.symbol],
      })),
      initialAmount: INITIAL_CAPITAL,
      simulatedYears: SIMULATION_YEARS,
      finalValue: finalExpected,
      annualizedReturn,
      volatility: portfolioStats?.stdDev ?? 0,
      sharpeRatio: portfolioStats?.sharpe ?? 0,
      score,
      diversificationScore,
    })
  }

  const lastYear = simulationData[simulationData.length - 1] as { expected: number } | undefined

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-5">
        <h2 className="text-white text-xl font-bold mb-1">📈 Portfolio Builder</h2>
        <p className="text-slate-400 text-sm">Allocate {formatUSD(INITIAL_CAPITAL)} across assets. Simulate {SIMULATION_YEARS}-year growth.</p>
        <p className="text-xs text-slate-500 mt-1">Data: S&P 500 + sector ETFs, historical returns 1990–2024</p>
      </div>

      {/* Asset allocation sliders */}
      <div className="bg-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex justify-between text-sm">
          <span className="text-slate-300">Asset Allocation</span>
          <span className={`font-bold ${remaining === 0 ? 'text-green-400' : remaining > 0 ? 'text-amber-400' : 'text-red-400'}`}>
            {remaining}% remaining
          </span>
        </div>

        {ASSETS.map(asset => {
          const w = weights[asset.symbol] ?? 0
          return (
            <div key={asset.symbol}>
              <div className="flex justify-between text-sm mb-1">
                <div>
                  <span className="text-white font-mono">{asset.symbol}</span>
                  <span className="text-slate-400 text-xs ml-2">{asset.name}</span>
                </div>
                <div className="text-right">
                  <span className="text-white font-bold">{w}%</span>
                  <span className="text-slate-500 text-xs ml-1">avg {formatPct(asset.avgReturn)} / yr</span>
                </div>
              </div>
              <input
                type="range" min={0} max={100} step={5} value={w}
                onChange={e => updateWeight(asset.symbol, Number(e.target.value))}
                disabled={simulated}
                className="w-full"
                style={{ accentColor: asset.color }}
              />
            </div>
          )
        })}
      </div>

      {/* Portfolio metrics */}
      {portfolioStats && totalWeight > 0 && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Expected Return', value: formatPct(portfolioStats.expectedReturn), color: '#4CAF50' },
            { label: 'Volatility (Risk)', value: formatPct(portfolioStats.stdDev), color: '#FF9800' },
            { label: 'Sharpe Ratio', value: portfolioStats.sharpe.toFixed(2), color: '#2196F3' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-slate-800 rounded-xl p-3 text-center">
              <div className="text-xs text-slate-500 mb-1">{label}</div>
              <div className="font-bold text-lg" style={{ color }}>{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Simulate button */}
      {!simulated && (
        <button
          onClick={runSimulation}
          disabled={totalWeight !== 100}
          className="w-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-600 disabled:cursor-not-allowed text-slate-900 font-bold py-4 rounded-xl transition-colors"
        >
          {totalWeight === 100 ? '🚀 Run 20-Year Simulation' : `Allocate ${remaining}% more to continue`}
        </button>
      )}

      {/* Simulation results */}
      {simulated && simulationData.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-5">
          <h3 className="text-white font-bold mb-1">20-Year Projection</h3>
          <p className="text-slate-400 text-sm mb-4">
            Expected portfolio value: <span className="text-amber-400 font-bold">{formatUSD(lastYear?.expected ?? 0)}</span>
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={simulationData as { year: number; conservative: number; expected: number; optimistic: number }[]}>
              <XAxis dataKey="year" tick={{ fill: '#94a3b8', fontSize: 11 }} label={{ value: 'Year', position: 'insideBottom', fill: '#64748b', fontSize: 11 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} />
              <Tooltip
                contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8 }}
                formatter={(v: number) => [formatUSD(v)]}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
              <Line dataKey="optimistic"   stroke="#4CAF50" dot={false} strokeWidth={1.5} name="Optimistic" />
              <Line dataKey="expected"     stroke="#2196F3" dot={false} strokeWidth={2.5} name="Expected" />
              <Line dataKey="conservative" stroke="#FF9800" dot={false} strokeWidth={1.5} name="Conservative" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
