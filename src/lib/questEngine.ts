// src/lib/questEngine.ts
// Part 3: Quest engine — evaluates choices, computes rewards, manages quest state

import questData from '../../data/curriculum/quest_scenarios.json'
import { computeXPMultiplier } from './adaptiveAI'
import type { DifficultyTier } from '../types/user'
import type { Quest, QuestNode, Choice, ChoiceRecord, QuestCompletion } from '../types/quest'

// ── Data Access ────────────────────────────────────────────────────────────────

export const getAllQuests = (): Quest[] =>
  questData.quests as unknown as Quest[]

export const getQuestById = (id: string): Quest | undefined =>
  getAllQuests().find(q => q.id === id)

export const getQuestsByWorld = (world: string): Quest[] =>
  getAllQuests().filter(q => q.world === world)

export const getAvailableQuests = (level: number, completedIds: string[]): Quest[] =>
  getAllQuests().filter(q =>
    q.minLevel <= level && !completedIds.includes(q.id)
  )

// ── Node Resolution ────────────────────────────────────────────────────────────

export const getNodeById = (quest: Quest, nodeId: string): QuestNode | undefined =>
  quest.nodes.find(n => n.id === nodeId)

export const getFirstNode = (quest: Quest): QuestNode =>
  quest.nodes[0]

// ── Choice Evaluation ──────────────────────────────────────────────────────────

interface EvaluateChoiceResult {
  choice: Choice
  isCorrect: boolean
  feedback: string
  xpBonus: number
  nextNodeId: string | null
}

/**
 * Evaluate a player's choice in a quest node.
 * Returns outcome details including feedback and XP bonus.
 */
export function evaluateChoice(
  quest: Quest,
  nodeId: string,
  choiceId: string,
  timeSecs: number
): EvaluateChoiceResult {
  const node = getNodeById(quest, nodeId)
  if (!node || !node.choices) {
    throw new Error(`Quest node ${nodeId} not found or has no choices`)
  }

  const choice = node.choices.find(c => c.id === choiceId)
  if (!choice) throw new Error(`Choice ${choiceId} not found in node ${nodeId}`)

  return {
    choice,
    isCorrect: choice.isCorrect,
    feedback: choice.feedback,
    xpBonus: choice.isCorrect ? choice.xpBonus : 0,
    nextNodeId: node.nextNodeId ?? null,
  }
}

// ── Quest Completion Scoring ───────────────────────────────────────────────────

interface ScoreQuestParams {
  quest: Quest
  choicesMade: ChoiceRecord[]
  timeTakenSecs: number
  playerTier: DifficultyTier
}

interface QuestScore {
  score: number       // 0.0–1.0
  xpEarned: number
  goldEarned: number
  bonusXP: number
  multiplier: number
  grade: 'S' | 'A' | 'B' | 'C' | 'F'
}

/**
 * Score a completed quest based on answer accuracy, speed, and difficulty tier.
 */
export function scoreQuest({
  quest,
  choicesMade,
  timeTakenSecs,
  playerTier,
}: ScoreQuestParams): QuestScore {
  const decisionNodes = quest.nodes.filter(n => n.type !== 'outcome')
  const correctCount = choicesMade.filter(c => c.correct).length
  const totalChoices = Math.max(choicesMade.length, 1)

  const accuracy = correctCount / totalChoices
  const expectedTimeSecs = quest.estimatedMins * 60
  const timeRatio = timeTakenSecs / expectedTimeSecs

  // Base score: 60% accuracy + 20% speed + 20% bonus XP earned
  const totalBonusXP = choicesMade.reduce((sum, c) => {
    if (!c.correct) return sum
    const node = getNodeById(quest, c.nodeId)
    const choice = node?.choices?.find(ch => ch.id === c.choiceId)
    return sum + (choice?.xpBonus ?? 0)
  }, 0)
  const maxBonusXP = quest.nodes
    .flatMap(n => n.choices ?? [])
    .filter(c => c.isCorrect)
    .reduce((sum, c) => sum + c.xpBonus, 0) || 1

  const score = Math.min(
    1.0,
    accuracy * 0.7 + Math.max(0, 1 - timeRatio) * 0.2 + (totalBonusXP / maxBonusXP) * 0.1
  )

  const multiplier = computeXPMultiplier(playerTier, timeRatio)
  const xpEarned = Math.round(quest.xpReward * score * multiplier)
  const goldEarned = Math.round(quest.goldReward * score)
  const bonusXP = Math.round(totalBonusXP * multiplier)

  const grade =
    score >= 0.95 ? 'S' :
    score >= 0.80 ? 'A' :
    score >= 0.65 ? 'B' :
    score >= 0.50 ? 'C' : 'F'

  return { score, xpEarned, goldEarned, bonusXP, multiplier, grade }
}

/**
 * Build a full QuestCompletion record after a player finishes a quest.
 */
export function buildCompletion(
  characterId: string,
  quest: Quest,
  choicesMade: ChoiceRecord[],
  timeTakenSecs: number,
  playerTier: DifficultyTier
): Omit<QuestCompletion, 'id'> {
  const { score, xpEarned, goldEarned } = scoreQuest({ quest, choicesMade, timeTakenSecs, playerTier })
  return {
    characterId,
    questId: quest.id,
    score,
    xpEarned,
    goldEarned,
    timeTakenSecs,
    choicesMade,
    completedAt: new Date().toISOString(),
  }
}
