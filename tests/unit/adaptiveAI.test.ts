// tests/unit/adaptiveAI.test.ts
// Part 5: Unit tests for adaptive difficulty engine

import { describe, it, expect } from '@jest/globals'
import {
  computeSuccessRate,
  consecutiveCorrect,
  consecutiveWrong,
  computeAdaptiveTier,
  computeXPMultiplier,
  getHintMessage,
} from '../../src/lib/adaptiveAI'
import type { ChoiceRecord } from '../../src/types/quest'

const makeChoice = (correct: boolean, timeSecs = 30): ChoiceRecord => ({
  nodeId: 'N001',
  choiceId: 'C001',
  correct,
  timeSecs,
})

const allCorrect   = Array.from({ length: 10 }, () => makeChoice(true,  20))
const allWrong     = Array.from({ length: 10 }, () => makeChoice(false, 80))
const mixed7of10   = [...Array.from({ length: 7 }, () => makeChoice(true, 25)),
                       ...Array.from({ length: 3 }, () => makeChoice(false, 70))]
const slowCorrect  = Array.from({ length: 10 }, () => makeChoice(true, 95))

describe('computeSuccessRate', () => {
  it('returns 1.0 for all correct', () => {
    expect(computeSuccessRate(allCorrect)).toBe(1.0)
  })
  it('returns 0.0 for all wrong', () => {
    expect(computeSuccessRate(allWrong)).toBe(0.0)
  })
  it('returns 0.7 for 7 of 10 correct', () => {
    expect(computeSuccessRate(mixed7of10)).toBeCloseTo(0.7)
  })
  it('returns 0.5 for empty (neutral start)', () => {
    expect(computeSuccessRate([])).toBe(0.5)
  })
})

describe('consecutiveCorrect', () => {
  it('counts streak of correct from tail', () => {
    const choices = [...Array.from({ length: 3 }, () => makeChoice(false)), ...Array.from({ length: 5 }, () => makeChoice(true))]
    expect(consecutiveCorrect(choices)).toBe(5)
  })
  it('returns 0 when last answer is wrong', () => {
    const choices = [...Array.from({ length: 5 }, () => makeChoice(true)), makeChoice(false)]
    expect(consecutiveCorrect(choices)).toBe(0)
  })
})

describe('consecutiveWrong', () => {
  it('counts 3 wrong at tail', () => {
    const choices = [...Array.from({ length: 4 }, () => makeChoice(true)), ...Array.from({ length: 3 }, () => makeChoice(false))]
    expect(consecutiveWrong(choices)).toBe(3)
  })
})

describe('computeAdaptiveTier — upgrades', () => {
  it('upgrades from BEGINNER to INTERMEDIATE when success rate ≥85% and 3+ consecutive and fast', () => {
    const fastCorrect = Array.from({ length: 10 }, () => makeChoice(true, 10))
    const result = computeAdaptiveTier({
      currentTier: 'BEGINNER',
      recentChoices: fastCorrect,
      questionsAtCurrentTier: 10, // past lockout
    })
    expect(result.direction).toBe('upgrade')
    expect(result.newTier).toBe('INTERMEDIATE')
  })

  it('stays at BEGINNER during lockout period', () => {
    const result = computeAdaptiveTier({
      currentTier: 'BEGINNER',
      recentChoices: allCorrect,
      questionsAtCurrentTier: 3, // still in lockout (< 5)
    })
    expect(result.direction).toBe('maintain')
  })

  it('does not upgrade past MASTER', () => {
    const result = computeAdaptiveTier({
      currentTier: 'MASTER',
      recentChoices: allCorrect,
      questionsAtCurrentTier: 10,
    })
    expect(result.newTier).toBe('MASTER')
  })
})

describe('computeAdaptiveTier — downgrades', () => {
  it('downgrades from INTERMEDIATE to BEGINNER when success rate ≤45%', () => {
    const result = computeAdaptiveTier({
      currentTier: 'INTERMEDIATE',
      recentChoices: allWrong,
      questionsAtCurrentTier: 10,
    })
    expect(result.direction).toBe('downgrade')
    expect(result.newTier).toBe('BEGINNER')
  })

  it('does not downgrade below BEGINNER', () => {
    const result = computeAdaptiveTier({
      currentTier: 'BEGINNER',
      recentChoices: allWrong,
      questionsAtCurrentTier: 10,
    })
    expect(result.newTier).toBe('BEGINNER')
  })

  it('maintains tier when in acceptable range', () => {
    const result = computeAdaptiveTier({
      currentTier: 'INTERMEDIATE',
      recentChoices: mixed7of10,
      questionsAtCurrentTier: 10,
    })
    expect(result.direction).toBe('maintain')
  })
})

describe('computeXPMultiplier', () => {
  it('returns 1.0 for BEGINNER with no speed bonus', () => {
    expect(computeXPMultiplier('BEGINNER', 0.8)).toBe(1.0)
  })
  it('returns 2.0 base for MASTER', () => {
    expect(computeXPMultiplier('MASTER', 0.8)).toBe(2.0)
  })
  it('adds speed bonus for under 50% time', () => {
    expect(computeXPMultiplier('BEGINNER', 0.4)).toBe(1.2) // 1.0 + 0.2
  })
  it('adds bigger speed bonus for under 30% time', () => {
    expect(computeXPMultiplier('BEGINNER', 0.2)).toBe(1.4) // 1.0 + 0.4
  })
})

describe('getHintMessage', () => {
  it('returns formula hint for BEGINNER when formula provided', () => {
    const hint = getHintMessage('BEGINNER', 'A = P(1+r)^t', 1)
    expect(hint).toContain('A = P(1+r)^t')
  })
  it('returns null for ADVANCED (no hints)', () => {
    const hint = getHintMessage('ADVANCED', 'formula', 1)
    expect(hint).toBeNull()
  })
  it('returns null when attempt exceeds maxHints', () => {
    const hint = getHintMessage('BEGINNER', 'formula', 99)
    expect(hint).toBeNull()
  })
})
