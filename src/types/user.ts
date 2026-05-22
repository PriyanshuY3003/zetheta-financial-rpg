// src/types/user.ts
// Part 2: Character creation and progression system types

export type CharacterClass = 'SAVER' | 'INVESTOR' | 'BUDGETER' | 'ENTREPRENEUR'
export type DifficultyTier = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'EXPERT' | 'MASTER'

// Stat range: 1–100 for RPG stats, 300–850 for credit score
export interface CharacterStats {
  savingsRate: number      // 1–100: How much % of income saved
  investmentIQ: number     // 1–100: Investment knowledge score
  budgetDiscipline: number // 1–100: Budget adherence score
  creditScore: number      // 300–850: Credit score simulation
  incomeGrowth: number     // 1–100: Income optimization focus
}

export interface Character {
  id: string
  userId: string
  name: string
  class: CharacterClass
  avatarId: string

  // Progression
  xp: number
  level: number
  gold: number
  currentWorld: string

  // Stats
  stats: CharacterStats

  // Adaptive difficulty
  currentDifficulty: DifficultyTier
  successStreak: number
  recentSuccessRate: number   // 0.0–1.0, last 10 answers

  createdAt: string
  updatedAt: string
}

export interface UserProfile {
  id: string
  email: string
  name: string
  image?: string
  character?: Character
  createdAt: string
}

export interface XPEvent {
  source: 'quest' | 'minigame' | 'achievement' | 'streak_bonus'
  sourceId: string
  xpGained: number
  multiplier: number
  finalXP: number
  newLevel?: number   // set if level-up occurred
  timestamp: string
}

export interface LevelConfig {
  level: number
  xpRequired: number    // total XP needed to reach this level
  xpToNext: number      // XP needed to advance to next level
  title: string         // "Novice Saver", "Financial Apprentice", etc.
  unlocksWorld?: string
}

// Class-specific stat bonuses applied at character creation
export const CLASS_STAT_BONUSES: Record<CharacterClass, Partial<CharacterStats>> = {
  SAVER: {
    savingsRate: 20,
    budgetDiscipline: 15,
    investmentIQ: 5,
    incomeGrowth: 5,
    creditScore: 640,
  },
  INVESTOR: {
    investmentIQ: 25,
    savingsRate: 10,
    budgetDiscipline: 5,
    incomeGrowth: 15,
    creditScore: 620,
  },
  BUDGETER: {
    budgetDiscipline: 25,
    savingsRate: 15,
    investmentIQ: 5,
    incomeGrowth: 5,
    creditScore: 660,
  },
  ENTREPRENEUR: {
    incomeGrowth: 25,
    investmentIQ: 15,
    savingsRate: 5,
    budgetDiscipline: 5,
    creditScore: 600,
  },
}

// XP required to reach each level (level 1–50)
export function xpForLevel(level: number): number {
  // Quadratic scaling: Level 1=0, Level 5=500, Level 10=2000, Level 25=15000, Level 50=75000
  return Math.floor(30 * Math.pow(level, 1.8))
}

export function levelFromXP(xp: number): number {
  let level = 1
  while (xpForLevel(level + 1) <= xp && level < 50) level++
  return level
}
