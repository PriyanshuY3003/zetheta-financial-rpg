'use client'
// src/app/game/quest/[id]/page.tsx
// Part 3: Individual quest page — loads quest, renders QuestDialogue

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import QuestDialogue from '../../../../components/game/QuestDialogue'
import { useGame } from '../../../../hooks/useGame'
import { useAdaptive } from '../../../../hooks/useGame'
import { getQuestById } from '../../../../lib/questEngine'
import { scoreToGrade, GRADE_COLORS, formatUSD } from '../../../../lib/gameUtils'
import type { Quest } from '../../../../types/quest'

type Phase = 'intro' | 'quest' | 'result'

interface QuestResult {
  score: number
  grade: string
  xpEarned?: number
  goldEarned?: number
}

export default function QuestPage() {
  const params = useParams()
  const router = useRouter()
  const questId = params.id as string

  const { character, startQuest, submitChoice, finishQuest, abandonQuest } = useGame()
  const { currentTier, recordChoice, getHint } = useAdaptive(character?.currentDifficulty)

  const [quest, setQuest] = useState<Quest | null>(null)
  const [phase, setPhase] = useState<Phase>('intro')
  const [result, setResult] = useState<QuestResult | null>(null)

  useEffect(() => {
    const q = getQuestById(questId)
    if (q) setQuest(q)
    else router.push('/game')
  }, [questId, router])

  const handleStart = () => {
    if (!quest) return
    startQuest(quest.id)
    setPhase('quest')
  }

  const handleChoice = async (nodeId: string, choiceId: string, timeSecs: number) => {
    const outcome = await submitChoice(nodeId, choiceId, timeSecs)
    if (outcome) {
      recordChoice({
        nodeId,
        choiceId,
        correct: outcome.result.isCorrect,
        timeSecs,
      })
    }
    return outcome
  }

  const handleComplete = async (score: number, grade: string) => {
    const scoreResult = await finishQuest(currentTier)
    setResult({ score, grade, xpEarned: scoreResult?.xpEarned, goldEarned: scoreResult?.goldEarned })
    setPhase('result')
  }

  if (!quest) return <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-400 animate-pulse">Loading quest...</div>

  // Determine time limit from difficulty
  const timeLimits: Record<string, number | null> = {
    BEGINNER: null, INTERMEDIATE: 90, ADVANCED: 60, EXPERT: 45, MASTER: 30,
  }
  const timeLimit = timeLimits[currentTier] ?? null
  const hint = getHint(undefined, 1)

  return (
    <div className="min-h-screen bg-slate-900 text-white py-8 px-4">
      <AnimatePresence mode="wait">

        {/* Intro screen */}
        {phase === 'intro' && (
          <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="max-w-lg mx-auto">
            <div className="bg-slate-800 rounded-2xl p-8 text-center space-y-5">
              <div className="text-5xl">📜</div>
              <div>
                <h1 className="text-2xl font-bold">{quest.title}</h1>
                <p className="text-slate-400 text-sm mt-1">{quest.world.replace(/_/g, ' ')} · {quest.difficulty}</p>
              </div>
              <div className="bg-slate-700 rounded-xl p-4 text-left">
                <div className="flex items-center gap-2 mb-3">
                  <span className="text-2xl">🧙</span>
                  <span className="text-amber-400 font-semibold">{quest.npcName}</span>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">{quest.intro}</p>
              </div>
              <div className="flex justify-around text-sm text-slate-400">
                <span>⭐ +{quest.xpReward} XP</span>
                <span>🪙 +{quest.goldReward} Gold</span>
                <span>⏱ ~{quest.estimatedMins} min</span>
              </div>
              {timeLimit && <p className="text-amber-400 text-xs">⚡ {timeLimit}s timer per question ({currentTier} mode)</p>}
              <button onClick={handleStart} className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-4 rounded-xl text-lg transition-colors">
                Begin Quest ⚔️
              </button>
            </div>
          </motion.div>
        )}

        {/* Quest dialogue */}
        {phase === 'quest' && (
          <motion.div key="quest" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <QuestDialogue
              quest={quest}
              initialNode={quest.nodes[0]}
              playerTier={currentTier}
              timeLimitSecs={timeLimit}
              onChoice={handleChoice}
              onComplete={handleComplete}
              onAbandon={() => { abandonQuest(); router.push('/game') }}
              hint={hint}
            />
          </motion.div>
        )}

        {/* Result screen */}
        {phase === 'result' && result && (
          <motion.div key="result" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="max-w-md mx-auto">
            <div className="bg-slate-800 rounded-2xl p-8 text-center space-y-5">
              <div className="text-6xl">{result.grade === 'S' ? '🏆' : result.grade === 'A' ? '⭐' : result.grade === 'F' ? '💀' : '✅'}</div>
              <div>
                <h2 className="text-2xl font-bold">Quest Complete!</h2>
                <p className="text-slate-400 text-sm mt-1">{quest.title}</p>
              </div>
              <div className="text-8xl font-bold" style={{ color: GRADE_COLORS[result.grade as keyof typeof GRADE_COLORS] }}>
                {result.grade}
              </div>
              <div className="flex justify-around bg-slate-700 rounded-xl p-4">
                <div><p className="text-slate-400 text-xs">Score</p><p className="text-white font-bold">{Math.round(result.score * 100)}%</p></div>
                <div><p className="text-slate-400 text-xs">XP Earned</p><p className="text-amber-400 font-bold">+{result.xpEarned?.toLocaleString()}</p></div>
                <div><p className="text-slate-400 text-xs">Gold</p><p className="text-yellow-400 font-bold">+{result.goldEarned} 🪙</p></div>
              </div>
              <div className="space-y-2">
                <button onClick={() => router.push('/game')} className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-3 rounded-xl transition-colors">
                  Back to World Map
                </button>
                <button onClick={() => router.push('/dashboard')} className="w-full bg-slate-700 hover:bg-slate-600 text-slate-300 py-3 rounded-xl text-sm transition-colors">
                  View Dashboard
                </button>
              </div>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  )
}
