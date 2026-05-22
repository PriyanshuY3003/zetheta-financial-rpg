'use client'
// src/components/game/QuestDialogue.tsx
// Part 3: Branching dialogue renderer with timer and hint system

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatTime, scoreToGrade, GRADE_COLORS } from '../../lib/gameUtils'
import type { Quest, QuestNode, Choice } from '../../types/quest'
import type { DifficultyTier } from '../../types/user'

interface QuestDialogueProps {
  quest: Quest
  initialNode: QuestNode
  playerTier: DifficultyTier
  timeLimitSecs: number | null
  onChoice: (nodeId: string, choiceId: string, timeSecs: number) => Promise<{
    result: { isCorrect: boolean; feedback: string; xpBonus: number; nextNodeId: string | null }
    nextNode: QuestNode | undefined
  } | null>
  onComplete: (score: number, grade: string) => void
  onAbandon: () => void
  hint?: string | null
}

type DialoguePhase = 'reading' | 'choosing' | 'feedback' | 'outcome'

export default function QuestDialogue({
  quest, initialNode, playerTier, timeLimitSecs,
  onChoice, onComplete, onAbandon, hint,
}: QuestDialogueProps) {
  const [currentNode, setCurrentNode] = useState<QuestNode>(initialNode)
  const [phase, setPhase] = useState<DialoguePhase>('reading')
  const [selectedChoice, setSelectedChoice] = useState<Choice | null>(null)
  const [lastResult, setLastResult] = useState<{ isCorrect: boolean; feedback: string; xpBonus: number } | null>(null)
  const [timeRemaining, setTimeRemaining] = useState<number>(timeLimitSecs ?? 999)
  const [nodeStartTime, setNodeStartTime] = useState<number>(Date.now())
  const [totalScore, setTotalScore] = useState(0)
  const [choiceCount, setChoiceCount] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [hintUsed, setHintUsed] = useState(false)

  // Timer countdown
  useEffect(() => {
    if (!timeLimitSecs || phase !== 'choosing') return
    setTimeRemaining(timeLimitSecs)
    const interval = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          clearInterval(interval)
          handleTimeout()
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [currentNode.id, phase, timeLimitSecs])

  const handleTimeout = useCallback(() => {
    // Auto-submit a wrong answer on timeout
    setLastResult({ isCorrect: false, feedback: '⏱️ Time\'s up! Always read the question carefully before the timer runs out.', xpBonus: 0 })
    setPhase('feedback')
    setChoiceCount(prev => prev + 1)
  }, [])

  const handleStartChoosing = () => setPhase('choosing')

  const handleChoiceSelect = async (choice: Choice) => {
    if (phase !== 'choosing') return
    setSelectedChoice(choice)
    const timeSecs = Math.floor((Date.now() - nodeStartTime) / 1000)

    const outcome = await onChoice(currentNode.id, choice.id, timeSecs)
    if (!outcome) return

    const { result, nextNode } = outcome
    setLastResult({ isCorrect: result.isCorrect, feedback: result.feedback, xpBonus: result.xpBonus })
    setChoiceCount(c => c + 1)
    if (result.isCorrect) setCorrectCount(c => c + 1)
    setPhase('feedback')

    // Advance to next node after feedback
    setTimeout(() => {
      if (nextNode) {
        setCurrentNode(nextNode)
        setNodeStartTime(Date.now())
        setSelectedChoice(null)
        setLastResult(null)
        setShowHint(false)
        setHintUsed(false)
        if (nextNode.type === 'outcome') {
          setPhase('outcome')
          const score = choiceCount > 0 ? (correctCount + (result.isCorrect ? 1 : 0)) / (choiceCount + 1) : 0
          setTotalScore(score)
          onComplete(score, scoreToGrade(score))
        } else {
          setPhase('reading')
        }
      }
    }, 2200)
  }

  const timerPct = timeLimitSecs ? (timeRemaining / timeLimitSecs) * 100 : 100
  const timerColor = timerPct > 50 ? '#4CAF50' : timerPct > 25 ? '#FF9800' : '#F44336'

  return (
    <div className="max-w-2xl mx-auto space-y-4">

      {/* Quest header */}
      <div className="bg-slate-800 rounded-xl p-4 flex items-center gap-3">
        <div className="text-2xl">🗺️</div>
        <div className="flex-1">
          <h2 className="text-white font-bold">{quest.title}</h2>
          <p className="text-slate-400 text-sm">{quest.npcName} · {quest.world.replace(/_/g, ' ')}</p>
        </div>
        <div className="text-right">
          <div className="text-amber-400 font-bold text-sm">+{quest.xpReward} XP</div>
          <div className="text-slate-400 text-xs">{quest.goldReward}🪙</div>
        </div>
      </div>

      {/* Timer bar */}
      {timeLimitSecs && phase === 'choosing' && (
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span className="text-slate-400">Time remaining</span>
            <span className="font-mono" style={{ color: timerColor }}>{formatTime(timeRemaining)}</span>
          </div>
          <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full transition-all"
              style={{ width: `${timerPct}%`, backgroundColor: timerColor }}
            />
          </div>
        </div>
      )}

      {/* NPC dialogue box */}
      <AnimatePresence mode="wait">
        <motion.div
          key={currentNode.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="bg-slate-800 rounded-2xl p-6"
        >
          {/* NPC avatar + name */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-slate-700 rounded-full flex items-center justify-center text-2xl">🧙</div>
            <div>
              <p className="text-white font-semibold">{quest.npcName}</p>
              <p className="text-slate-500 text-xs">Financial Guide</p>
            </div>
          </div>

          {/* Question text */}
          <div className="bg-slate-750 rounded-xl p-4 mb-4 border border-slate-700">
            <p className="text-slate-200 leading-relaxed">{currentNode.text}</p>
          </div>

          {/* Hint toggle */}
          {hint && !hintUsed && phase === 'choosing' && (
            <button
              onClick={() => { setShowHint(true); setHintUsed(true) }}
              className="text-xs text-amber-400 hover:text-amber-300 mb-3 transition-colors"
            >
              💡 Show hint {hintUsed ? '(used)' : ''}
            </button>
          )}
          {showHint && hint && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-amber-400/10 border border-amber-400/30 rounded-lg p-3 mb-3 text-sm text-amber-200"
            >
              {hint}
            </motion.div>
          )}

          {/* Choices */}
          {currentNode.choices && phase !== 'outcome' && (
            <div className="space-y-2">
              {phase === 'reading' && (
                <button
                  onClick={handleStartChoosing}
                  className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-3 rounded-xl transition-colors"
                >
                  Choose your answer →
                </button>
              )}
              {(phase === 'choosing' || phase === 'feedback') && currentNode.choices.map((choice) => {
                let buttonStyle = 'border-slate-600 bg-slate-700/50 text-slate-200 hover:border-slate-500'
                if (phase === 'feedback') {
                  if (choice.id === selectedChoice?.id) {
                    buttonStyle = lastResult?.isCorrect
                      ? 'border-green-500 bg-green-500/20 text-green-200'
                      : 'border-red-500 bg-red-500/20 text-red-200'
                  } else if (choice.isCorrect) {
                    buttonStyle = 'border-green-500/50 bg-green-500/10 text-green-300'
                  } else {
                    buttonStyle = 'border-slate-700 bg-slate-800 text-slate-500'
                  }
                }
                return (
                  <button
                    key={choice.id}
                    onClick={() => handleChoiceSelect(choice)}
                    disabled={phase === 'feedback'}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all duration-200 ${buttonStyle}
                      ${phase === 'choosing' ? 'cursor-pointer hover:scale-[1.01]' : 'cursor-default'}`}
                  >
                    <span className="text-sm">{choice.text}</span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Feedback message */}
          {phase === 'feedback' && lastResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`mt-4 p-4 rounded-xl border ${lastResult.isCorrect
                ? 'bg-green-500/10 border-green-500/40 text-green-200'
                : 'bg-red-500/10 border-red-500/40 text-red-200'}`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span>{lastResult.isCorrect ? '✅' : '❌'}</span>
                <span className="font-semibold text-sm">
                  {lastResult.isCorrect ? `Correct! +${lastResult.xpBonus} bonus XP` : 'Incorrect'}
                </span>
              </div>
              <p className="text-sm opacity-80">{lastResult.feedback}</p>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {/* Abandon button */}
      <button
        onClick={onAbandon}
        className="w-full text-slate-500 hover:text-slate-400 text-sm py-2 transition-colors"
      >
        ← Abandon quest
      </button>
    </div>
  )
}
