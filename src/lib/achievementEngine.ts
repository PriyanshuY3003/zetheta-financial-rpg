// src/lib/achievementEngine.ts
// Part 6: Achievement and certification checker
// Evaluates all badge conditions against current user state

import badgesData from '../../data/achievements/badges_config.json'
import type { Achievement, AchievementCondition } from '../types/quest'
import type { Character } from '../types/user'

export const getAllAchievements = (): Achievement[] =>
  badgesData.badges as unknown as Achievement[]

export const getAchievementById = (id: string): Achievement | undefined =>
  getAllAchievements().find(a => a.id === id)

// ── Condition Evaluators ────────────────────────────────────────────────────────

interface UserState {
  character: Character
  completedQuestIds: string[]
  completedWorldIds: string[]    // worlds where all quests are done
  correctStreak: number          // current consecutive correct answers
  lastQuestTimeRatio?: number    // timeTaken / allotted for last quest
  miniGameScores: Record<string, number>  // gameType → best score
  miniGameReturns: Record<string, number> // gameType → best return (investing)
  unlockedAchievementIds: string[]
}

function evaluateCondition(
  condition: AchievementCondition,
  state: UserState
): boolean {
  switch (condition.type) {
    case 'questCount':
      return state.completedQuestIds.length >= (condition.value ?? 1)

    case 'worldComplete':
      return condition.world ? state.completedWorldIds.includes(condition.world) : false

    case 'allWorldsComplete':
      return ['budget_village', 'savings_forest', 'investment_city', 'credit_castle', 'tax_tower']
        .every(w => state.completedWorldIds.includes(w))

    case 'correctStreak':
      return state.correctStreak >= (condition.value ?? 1)

    case 'speedRun':
      return (state.lastQuestTimeRatio ?? 1) <= (condition.timeRatio ?? 0.3)

    case 'miniGamePerfect':
      return condition.gameType
        ? (state.miniGameScores[condition.gameType] ?? 0) >= 1.0
        : false

    case 'miniGameScore':
      return condition.gameType
        ? (state.miniGameReturns[condition.gameType] ?? 0) >= (condition.minReturn ?? 0)
        : false

    case 'level':
      return state.character.level >= (condition.value ?? 1)

    case 'allCertifications': {
      const certBadges = getAllAchievements().filter(a => a.isCertification)
      return certBadges.every(a =>
        state.unlockedAchievementIds.includes(a.id)
      )
    }

    default:
      return false
  }
}

/**
 * Check all achievement conditions against current user state.
 * Returns array of newly unlocked achievement IDs.
 */
export function checkAchievements(state: UserState): string[] {
  const allAchievements = getAllAchievements()
  const newlyUnlocked: string[] = []

  for (const achievement of allAchievements) {
    if (state.unlockedAchievementIds.includes(achievement.id)) continue
    if (evaluateCondition(achievement.condition, state)) {
      newlyUnlocked.push(achievement.id)
    }
  }

  return newlyUnlocked
}

/**
 * Get all certification badges (subset of achievements used for official certs).
 */
export const getCertifications = (): Achievement[] =>
  getAllAchievements().filter(a => a.isCertification)

/**
 * Format achievement XP bonus text for UI display.
 */
export const formatXPBonus = (xpBonus: number): string =>
  xpBonus > 0 ? `+${xpBonus.toLocaleString()} XP` : 'No XP bonus'
