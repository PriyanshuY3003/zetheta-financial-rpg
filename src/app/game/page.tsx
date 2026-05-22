'use client'
// src/app/game/page.tsx
// Part 3: Main quest world map — shows available worlds and quests

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useGameStore } from '../../store/gameStore'
import { WORLDS } from '../../lib/gameUtils'
import CharacterStats from '../../components/game/CharacterStats'
import type { Character } from '../../types/user'

interface QuestSummary {
  id: string; title: string; world: string; difficulty: string
  xpReward: number; estimatedMins: number; status: string
}

export default function GamePage() {
  const character = useGameStore(s => s.character)
  const currentWorld = useGameStore(s => s.currentWorld)
  const setWorld = useGameStore(s => s.setWorld)
  const [quests, setQuests] = useState<QuestSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/users').then(r => r.json()).then(data => {
      if (data.character) useGameStore.getState().setCharacter(data.character)
    })
    fetch('/api/quests').then(r => r.json()).then(data => {
      setQuests(data.quests ?? [])
      setLoading(false)
    })
  }, [])

  const worldQuests = quests.filter(q => q.world === currentWorld)
  const selectedWorld = WORLDS.find(w => w.id === currentWorld)

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

          {/* Sidebar */}
          <div className="lg:col-span-1 space-y-4">
            {character && <CharacterStats character={character} compact />}
            <div className="space-y-2">
              <Link href="/dashboard" className="block text-center bg-slate-700 hover:bg-slate-600 text-slate-300 py-2 rounded-xl text-sm transition-colors">
                📊 Dashboard
              </Link>
              <Link href="/game/minigame/budgeting" className="block text-center bg-slate-700 hover:bg-slate-600 text-slate-300 py-2 rounded-xl text-sm transition-colors">
                💰 Budget Mini-Game
              </Link>
              <Link href="/game/minigame/investing" className="block text-center bg-slate-700 hover:bg-slate-600 text-slate-300 py-2 rounded-xl text-sm transition-colors">
                📈 Invest Mini-Game
              </Link>
            </div>
          </div>

          {/* Main area */}
          <div className="lg:col-span-3 space-y-5">
            {/* World selector */}
            <div>
              <h1 className="text-2xl font-bold mb-4">🗺️ World Map</h1>
              <div className="flex gap-2 flex-wrap">
                {WORLDS.map(world => {
                  const locked = (character?.level ?? 1) < world.minLevel
                  return (
                    <button
                      key={world.id}
                      onClick={() => !locked && setWorld(world.id)}
                      disabled={locked}
                      className={`px-4 py-2 rounded-xl text-sm font-medium transition-all
                        ${currentWorld === world.id
                          ? 'text-slate-900 font-bold'
                          : locked
                          ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                          : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                      style={currentWorld === world.id ? { backgroundColor: world.color } : {}}
                    >
                      {world.icon} {world.label}
                      {locked && <span className="ml-1 text-xs">Lv.{world.minLevel}</span>}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Selected world description */}
            {selectedWorld && (
              <div className="bg-slate-800 rounded-xl p-4 border-l-4" style={{ borderColor: selectedWorld.color }}>
                <h2 className="font-bold">{selectedWorld.icon} {selectedWorld.label}</h2>
                <p className="text-slate-400 text-sm mt-1">{selectedWorld.description}</p>
              </div>
            )}

            {/* Quest list */}
            <div className="space-y-3">
              <h3 className="text-slate-300 font-medium">Available Quests</h3>
              {loading ? (
                <div className="text-slate-500 text-sm animate-pulse">Loading quests...</div>
              ) : worldQuests.length === 0 ? (
                <div className="bg-slate-800 rounded-xl p-6 text-center text-slate-400">
                  No quests available in this world yet. Level up to unlock more!
                </div>
              ) : (
                worldQuests.map((quest, i) => (
                  <motion.div
                    key={quest.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`bg-slate-800 rounded-xl p-4 flex items-center gap-4
                      ${quest.status === 'LOCKED' ? 'opacity-50' : ''}`}
                  >
                    <div className="text-2xl">
                      {quest.status === 'COMPLETED' ? '✅' : quest.status === 'LOCKED' ? '🔒' : '📜'}
                    </div>
                    <div className="flex-1">
                      <h4 className="text-white font-semibold">{quest.title}</h4>
                      <div className="flex gap-3 mt-1 text-xs text-slate-500">
                        <span>{quest.difficulty}</span>
                        <span>~{quest.estimatedMins} min</span>
                        <span className="text-amber-400">+{quest.xpReward} XP</span>
                      </div>
                    </div>
                    {quest.status === 'AVAILABLE' && (
                      <Link
                        href={`/game/quest/${quest.id}`}
                        className="bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold px-4 py-2 rounded-xl text-sm transition-colors"
                      >
                        Start →
                      </Link>
                    )}
                    {quest.status === 'COMPLETED' && (
                      <Link
                        href={`/game/quest/${quest.id}`}
                        className="text-slate-500 hover:text-slate-300 text-sm transition-colors"
                      >
                        Replay
                      </Link>
                    )}
                  </motion.div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
