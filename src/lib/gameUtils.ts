// src/lib/gameUtils.ts
// Shared utility functions used across client and server

import type { DifficultyTier } from '../types/user'

// ── XP & Level Utilities ───────────────────────────────────────────────────────

/** Total XP required to reach a given level */
export function xpForLevel(level: number): number {
  return Math.floor(30 * Math.pow(level, 1.8))
}

/** Current level from total XP */
export function levelFromXP(xp: number): number {
  let level = 1
  while (xpForLevel(level + 1) <= xp && level < 50) level++
  return level
}

/** XP remaining to next level */
export function xpToNextLevel(xp: number): number {
  const currentLevel = levelFromXP(xp)
  return xpForLevel(currentLevel + 1) - xp
}

/** Progress percentage within current level (0–100) */
export function levelProgress(xp: number): number {
  const currentLevel = levelFromXP(xp)
  const currentFloor = xpForLevel(currentLevel)
  const nextFloor = xpForLevel(currentLevel + 1)
  return Math.round(((xp - currentFloor) / (nextFloor - currentFloor)) * 100)
}

/** Level title by number */
export function levelTitle(level: number): string {
  const titles: Record<number, string> = {
    1: 'Penny Pincher', 5: 'Budget Apprentice', 10: 'Savings Scout',
    15: 'Market Initiate', 20: 'Credit Adept', 25: 'Investment Journeyman',
    30: 'Fiscal Strategist', 35: 'Portfolio Knight', 40: 'Wealth Architect',
    45: 'Finance Sage', 50: 'Certified Finance Legend',
  }
  const milestone = Math.max(...Object.keys(titles).map(Number).filter(k => k <= level))
  return titles[milestone] ?? 'Novice Saver'
}

// ── Gold & Currency ────────────────────────────────────────────────────────────

/** Format a number as in-game currency (gold coins) */
export function formatGold(gold: number): string {
  return `${gold.toLocaleString()} 🪙`
}

/** Format a real currency amount (USD) */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

/** Format a percentage */
export function formatPct(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`
}

// ── Difficulty ─────────────────────────────────────────────────────────────────

export const DIFFICULTY_LABELS: Record<DifficultyTier, string> = {
  BEGINNER: 'Beginner',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
  EXPERT: 'Expert',
  MASTER: 'Master',
}

export const DIFFICULTY_COLORS: Record<DifficultyTier, string> = {
  BEGINNER: '#4CAF50',
  INTERMEDIATE: '#2196F3',
  ADVANCED: '#FF9800',
  EXPERT: '#9C27B0',
  MASTER: '#F44336',
}

// ── Score / Grade ──────────────────────────────────────────────────────────────

export type QuestGrade = 'S' | 'A' | 'B' | 'C' | 'F'

export function scoreToGrade(score: number): QuestGrade {
  if (score >= 0.95) return 'S'
  if (score >= 0.80) return 'A'
  if (score >= 0.65) return 'B'
  if (score >= 0.50) return 'C'
  return 'F'
}

export const GRADE_COLORS: Record<QuestGrade, string> = {
  S: '#FFD700',
  A: '#4CAF50',
  B: '#2196F3',
  C: '#FF9800',
  F: '#F44336',
}

// ── World Metadata ─────────────────────────────────────────────────────────────

export interface WorldMeta {
  id: string
  label: string
  minLevel: number
  color: string
  icon: string
  description: string
}

export const WORLDS: WorldMeta[] = [
  { id: 'budget_village',   label: 'Budget Village',   minLevel: 1,  color: '#4CAF50', icon: '🏘️', description: 'Master budgeting and expense tracking' },
  { id: 'savings_forest',   label: 'Savings Forest',   minLevel: 5,  color: '#2196F3', icon: '🌲', description: 'Grow your money with compound interest' },
  { id: 'investment_city',  label: 'Investment City',  minLevel: 10, color: '#9C27B0', icon: '🏙️', description: 'Navigate stocks, ETFs, and retirement accounts' },
  { id: 'credit_castle',    label: 'Credit Castle',    minLevel: 15, color: '#FF9800', icon: '🏰', description: 'Build and protect your credit score' },
  { id: 'tax_tower',        label: 'Tax Tower',        minLevel: 20, color: '#F44336', icon: '🗼', description: 'Optimize taxes and minimize liability' },
]

export const getWorldMeta = (id: string): WorldMeta | undefined =>
  WORLDS.find(w => w.id === id)

// ── Time Utilities ─────────────────────────────────────────────────────────────

/** Format seconds into mm:ss display */
export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}:${s.toString().padStart(2, '0')}`
}

/** Calculate elapsed seconds from a start timestamp */
export function elapsedSecs(startMs: number): number {
  return Math.floor((Date.now() - startMs) / 1000)
}

// ── Financial Math ─────────────────────────────────────────────────────────────

/** Compound interest: A = P(1 + r/n)^(nt) */
export function compoundInterest(
  principal: number,
  annualRate: number,
  n: number,     // compounding frequency per year
  years: number
): number {
  return principal * Math.pow(1 + annualRate / n, n * years)
}

/** Simple monthly payment for a loan (amortization) */
export function monthlyPayment(
  principal: number,
  annualRate: number,
  months: number
): number {
  const r = annualRate / 12
  if (r === 0) return principal / months
  return (principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1)
}

/** Months to pay off a credit card with minimum payments */
export function monthsToPayOff(
  balance: number,
  annualRate: number,
  monthlyPaymentAmt: number
): number {
  const r = annualRate / 12
  if (monthlyPaymentAmt <= balance * r) return Infinity // never pays off
  return Math.ceil(-Math.log(1 - (r * balance) / monthlyPaymentAmt) / Math.log(1 + r))
}

/** Rule of 72: years to double at a given annual rate */
export function ruleOf72(annualRatePct: number): number {
  return 72 / annualRatePct
}

/** Net present value */
export function npv(rate: number, cashflows: number[]): number {
  return cashflows.reduce((acc, cf, t) => acc + cf / Math.pow(1 + rate, t), 0)
}
