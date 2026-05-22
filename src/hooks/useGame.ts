// src/hooks/useGame.ts
// Part 3: Custom hook wrapping game store with quest lifecycle logic

import { useCallback } from 'react'
import { useGameStore } from '../store/gameStore'
import { getQuestById, evaluateChoice, scoreQuest, buildCompletion } from '../lib/questEngine'
import { levelFromXP, xpToNextLevel } from '../lib/gameUtils'
import type { Quest } from '../types/quest'
import type { DifficultyTier } from '../types/user'

export function useGame() {
  const store = useGameStore()

  const startQuest = useCallback((questId: string) => {
    const quest = getQuestById(questId)
    if (!quest) throw new Error(`Quest ${questId} not found`)
    store.startQuest(quest)
  }, [store])

  const submitChoice = useCallback(async (
    nodeId: string,
    choiceId: string,
    timeSecs: number
  ) => {
    const { activeQuest, character } = store
    if (!activeQuest || !character) return null

    const result = evaluateChoice(activeQuest.quest, nodeId, choiceId, timeSecs)

    const choiceRecord = {
      nodeId,
      choiceId,
      correct: result.isCorrect,
      timeSecs,
    }

    // Find next node
    const nextNode = activeQuest.quest.nodes.find(
      n => n.id === result.nextNodeId
    )

    if (nextNode) {
      store.advanceNode(nextNode, choiceRecord)
    }

    return { result, choiceRecord, nextNode }
  }, [store])

  const finishQuest = useCallback(async (playerTier: DifficultyTier) => {
    const { activeQuest, character } = store
    if (!activeQuest || !character) return

    const timeTakenSecs = Math.floor((Date.now() - activeQuest.startedAt) / 1000)
    const scoreResult = scoreQuest({
      quest: activeQuest.quest,
      choicesMade: activeQuest.choicesMade,
      timeTakenSecs,
      playerTier,
    })

    // Submit to API
    await fetch('/api/quests/complete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        questId: activeQuest.quest.id,
        choicesMade: activeQuest.choicesMade,
        timeTakenSecs,
        playerTier,
      }),
    })

    store.completeQuest()
    store.addXPEvent({
      source: 'quest',
      sourceId: activeQuest.quest.id,
      xpGained: scoreResult.xpEarned,
      multiplier: scoreResult.multiplier,
      finalXP: scoreResult.xpEarned + scoreResult.bonusXP,
      newLevel: levelFromXP((character.xp || 0) + scoreResult.xpEarned + scoreResult.bonusXP),
      timestamp: new Date().toISOString(),
    })

    return scoreResult
  }, [store])

  return {
    character: store.character,
    activeQuest: store.activeQuest,
    completedQuestIds: store.completedQuestIds,
    currentWorld: store.currentWorld,
    startQuest,
    submitChoice,
    finishQuest,
    abandonQuest: store.abandonQuest,
    setWorld: store.setWorld,
    xpToNext: store.character ? xpToNextLevel(store.character.xp) : 0,
    currentLevel: store.character ? levelFromXP(store.character.xp) : 1,
  }
}

// ─────────────────────────────────────────────────────────────────────────────

// src/hooks/useAdaptive.ts
// Part 5: Hook that tracks performance signals and returns adaptive tier

import { useState, useCallback } from 'react'
import { computeAdaptiveTier, computeSuccessRate, getHintMessage } from '../lib/adaptiveAI'
import type { ChoiceRecord } from '../types/quest'

export function useAdaptive(initialTier: DifficultyTier = 'BEGINNER') {
  const [currentTier, setCurrentTier] = useState<DifficultyTier>(initialTier)
  const [recentChoices, setRecentChoices] = useState<ChoiceRecord[]>([])
  const [questionsAtTier, setQuestionsAtTier] = useState(0)
  const [lastDecision, setLastDecision] = useState<ReturnType<typeof computeAdaptiveTier> | null>(null)

  const recordChoice = useCallback((choice: ChoiceRecord) => {
    setRecentChoices(prev => {
      const updated = [...prev, choice].slice(-10)

      const decision = computeAdaptiveTier({
        currentTier,
        recentChoices: updated,
        questionsAtCurrentTier: questionsAtTier + 1,
      })

      setLastDecision(decision)
      setQuestionsAtTier(prev2 => decision.tierChanged ? 0 : prev2 + 1)
      if (decision.tierChanged) setCurrentTier(decision.newTier)

      return updated
    })
  }, [currentTier, questionsAtTier])

  const getHint = useCallback((formula?: string, attempt = 1) =>
    getHintMessage(currentTier, formula, attempt),
    [currentTier]
  )

  const successRate = computeSuccessRate(recentChoices)

  return {
    currentTier,
    successRate,
    recentChoices,
    lastDecision,
    hintConfig: lastDecision?.hintConfig,
    recordChoice,
    getHint,
    resetWindow: () => setRecentChoices([]),
  }
}
