// src/lib/adaptiveAI.ts
// Part 5: Adaptive learning and difficulty adjustment engine
// Algorithm: sliding window success rate + consecutive streak + time-on-task signals

import matrixData from '../../data/curriculum/difficulty_matrix.json'
import type { DifficultyTier } from '../types/user'
import type { ChoiceRecord } from '../types/quest'

interface AdaptiveState {
  currentTier: DifficultyTier
  recentChoices: ChoiceRecord[]   // last N choices (window)
  questionsAtCurrentTier: number  // for lockout period
}

interface AdaptiveDecision {
  newTier: DifficultyTier
  tierChanged: boolean
  direction: 'upgrade' | 'downgrade' | 'maintain'
  reason: string
  hintConfig: HintConfig
  miniGameConfig: Record<string, unknown>
}

interface HintConfig {
  showFormula: boolean
  showWorkings: boolean
  highlightCorrectRange: boolean
  maxHints: number
}

const TIERS: DifficultyTier[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT', 'MASTER']
const WINDOW = matrixData.transitionRules.windowSize
const LOCKOUT = matrixData.transitionRules.lockoutPeriod

// ── Core Adaptive Functions ────────────────────────────────────────────────────

/**
 * Compute the rolling success rate over the last WINDOW answers.
 * Returns 0.0–1.0.
 */
export function computeSuccessRate(choices: ChoiceRecord[]): number {
  const window = choices.slice(-WINDOW)
  if (window.length === 0) return 0.5  // neutral start
  return window.filter(c => c.correct).length / window.length
}

/**
 * Count current consecutive correct answers from the tail of the window.
 */
export function consecutiveCorrect(choices: ChoiceRecord[]): number {
  let streak = 0
  for (let i = choices.length - 1; i >= 0; i--) {
    if (choices[i].correct) streak++
    else break
  }
  return streak
}

/**
 * Count current consecutive wrong answers from the tail of the window.
 */
export function consecutiveWrong(choices: ChoiceRecord[]): number {
  let streak = 0
  for (let i = choices.length - 1; i >= 0; i--) {
    if (!choices[i].correct) streak++
    else break
  }
  return streak
}

/**
 * Compute average time ratio (actual time / allotted time) over window.
 * Returns < 1.0 if answering fast, > 1.0 if over the time limit.
 */
export function computeAvgTimeRatio(
  choices: ChoiceRecord[],
  allottedSecs: number
): number {
  const window = choices.slice(-WINDOW)
  if (window.length === 0 || allottedSecs === 0) return 0.5
  const avgTime = window.reduce((sum, c) => sum + c.timeSecs, 0) / window.length
  return avgTime / allottedSecs
}

/**
 * Main adaptive decision function.
 * Given the current adaptive state, returns the recommended tier and config.
 */
export function computeAdaptiveTier(state: AdaptiveState): AdaptiveDecision {
  const { currentTier, recentChoices, questionsAtCurrentTier } = state

  const tierConfig = matrixData.tiers[currentTier]
  const allottedSecs = ('timeLimitSecs' in tierConfig ? (tierConfig as { timeLimitSecs?: number }).timeLimitSecs : null) ?? 9999

  const successRate   = computeSuccessRate(recentChoices)
  const consCorrect   = consecutiveCorrect(recentChoices)
  const consWrong     = consecutiveWrong(recentChoices)
  const avgTimeRatio  = computeAvgTimeRatio(recentChoices, allottedSecs)

  const up   = matrixData.transitionRules.upgradeThresholds
  const down = matrixData.transitionRules.downgradeThresholds

  const currentTierIdx = TIERS.indexOf(currentTier)
  const inLockout = questionsAtCurrentTier < LOCKOUT

  let newTier = currentTier
  let direction: 'upgrade' | 'downgrade' | 'maintain' = 'maintain'
  let reason = 'Maintaining current difficulty'

  if (!inLockout) {
    // Check upgrade conditions
    if (
      currentTierIdx < TIERS.length - 1 &&
      successRate >= up.successRate &&
      consCorrect >= up.minConsecutiveCorrect &&
      avgTimeRatio <= up.avgTimeRatio
    ) {
      newTier = TIERS[currentTierIdx + 1]
      direction = 'upgrade'
      reason = `Success rate ${(successRate * 100).toFixed(0)}% ≥ ${up.successRate * 100}%, ${consCorrect} consecutive correct, fast response`
    }
    // Check downgrade conditions
    else if (
      currentTierIdx > 0 &&
      (successRate <= down.successRate ||
        consWrong >= down.maxConsecutiveWrong ||
        avgTimeRatio >= down.avgTimeRatio)
    ) {
      newTier = TIERS[currentTierIdx - 1]
      direction = 'downgrade'
      const reasons = []
      if (successRate <= down.successRate) reasons.push(`success rate ${(successRate * 100).toFixed(0)}% ≤ ${down.successRate * 100}%`)
      if (consWrong >= down.maxConsecutiveWrong) reasons.push(`${consWrong} consecutive wrong`)
      if (avgTimeRatio >= down.avgTimeRatio) reasons.push('consistently over time limit')
      reason = `Reducing difficulty: ${reasons.join(', ')}`
    }
  }

  const newTierConfig = matrixData.tiers[newTier]
  const hintKey = newTierConfig.hintLevel as keyof typeof matrixData.hintConfig
  const hintConfig = matrixData.hintConfig[hintKey] as HintConfig

  return {
    newTier,
    tierChanged: newTier !== currentTier,
    direction,
    reason,
    hintConfig,
    miniGameConfig: newTierConfig.miniGameConfig as Record<string, unknown>,
  }
}

/**
 * Compute XP multiplier for the given tier and optional time ratio bonus.
 */
export function computeXPMultiplier(tier: DifficultyTier, timeRatio: number): number {
  const baseMultiplier = matrixData.xpMultipliers[tier]
  const speedBonuses = matrixData.xpMultipliers.speedBonus
  let bonus = 0
  if (timeRatio <= 0.30) bonus = speedBonuses.under30pctTime
  else if (timeRatio <= 0.50) bonus = speedBonuses.under50pctTime
  return baseMultiplier + bonus
}

/**
 * Returns a recommended hint message for the current tier and question attempt.
 */
export function getHintMessage(
  tier: DifficultyTier,
  formula?: string,
  attempt: number = 1
): string | null {
  const hintKey = matrixData.tiers[tier].hintLevel as keyof typeof matrixData.hintConfig
  const config = matrixData.hintConfig[hintKey]

  if (config.maxHints === 0) return null
  if (attempt > config.maxHints) return null

  if (config.showFormula && formula) return `💡 Formula hint: ${formula}`
  if (config.showWorkings) return '💡 Try breaking this into smaller steps. Start with what you know.'
  return null
}
