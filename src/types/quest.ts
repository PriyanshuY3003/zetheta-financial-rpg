// src/types/quest.ts  — Part 3: Quest engine types
// src/types/achievement.ts — Part 6: Achievement types

// ─── Quest Types ─────────────────────────────────────────────────────────────

export type QuestStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED'
export type NodeType = 'dialogue' | 'scenario' | 'decision' | 'outcome'

export interface Choice {
  id: string
  text: string
  isCorrect: boolean
  xpBonus: number
  feedback: string
}

export interface QuestNode {
  id: string
  type: NodeType
  text: string
  hint?: string
  choices?: Choice[]
  nextNodeId?: string
  // outcome node only
  xpAwarded?: number
  goldAwarded?: number
  statBoosts?: Record<string, number>
  unlocksQuestId?: string
  unlocksWorld?: string
}

export interface Quest {
  id: string
  title: string
  world: string
  conceptId: string
  difficulty: import('./user').DifficultyTier
  minLevel: number
  xpReward: number
  goldReward: number
  estimatedMins: number
  npcName: string
  npcAvatar: string
  intro: string
  nodes: QuestNode[]
}

export interface QuestCompletion {
  id: string
  characterId: string
  questId: string
  score: number          // 0.0–1.0
  xpEarned: number
  goldEarned: number
  timeTakenSecs: number
  choicesMade: ChoiceRecord[]
  completedAt: string
}

export interface ChoiceRecord {
  nodeId: string
  choiceId: string
  correct: boolean
  timeSecs: number
}

// ─── Achievement Types ────────────────────────────────────────────────────────

export type CertificationTier = 'BRONZE' | 'SILVER' | 'GOLD'

export type AchievementConditionType =
  | 'questCount'
  | 'worldComplete'
  | 'allWorldsComplete'
  | 'correctStreak'
  | 'speedRun'
  | 'miniGamePerfect'
  | 'miniGameScore'
  | 'level'
  | 'allCertifications'

export interface AchievementCondition {
  type: AchievementConditionType
  value?: number
  world?: string
  timeRatio?: number
  gameType?: string
  minScore?: number
  minReturn?: number
}

export interface Achievement {
  id: string
  name: string
  description: string
  iconPath: string
  tier: CertificationTier
  xpBonus: number
  isCertification: boolean
  condition: AchievementCondition
}

export interface UserAchievement {
  achievementId: string
  achievement: Achievement
  unlockedAt: string
}

// ─── Mini-Game Types ──────────────────────────────────────────────────────────

export type MiniGameType = 'BUDGETING' | 'INVESTING' | 'SAVING' | 'CREDIT' | 'TAX'

export interface BudgetScenario {
  id: string
  name: string
  monthlyNetIncome: number
  categories: BudgetCategory[]
  difficulty: string
}

export interface BudgetCategory {
  id: string
  name: string
  type: 'need' | 'want' | 'savings'
  suggestedAmount: number
  minAmount: number
  maxAmount: number
  description: string
}

export interface BudgetAllocation {
  categoryId: string
  allocatedAmount: number
}

export interface BudgetGameResult {
  scenarioId: string
  allocations: BudgetAllocation[]
  totalNeeds: number
  totalWants: number
  totalSavings: number
  score: number           // 0.0–1.0
  deviationFromIdeal: number
  feedback: string[]
}

export interface PortfolioAsset {
  symbol: string
  name: string
  sector: string
  allocationPct: number   // 0–100, must sum to 100
  historicalReturns: number[]  // annual returns array
}

export interface InvestGameResult {
  portfolioId: string
  assets: PortfolioAsset[]
  initialAmount: number
  simulatedYears: number
  finalValue: number
  annualizedReturn: number
  volatility: number
  sharpeRatio: number
  score: number           // 0.0–1.0
  diversificationScore: number
}
