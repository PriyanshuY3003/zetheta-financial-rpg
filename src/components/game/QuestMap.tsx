'use client'
// src/components/game/QuestMap.tsx
// Part 3: Interactive SVG world map with locked/unlocked zones and quest pins

import { motion } from 'framer-motion'
import { WORLDS, type WorldMeta } from '../../lib/gameUtils'

interface QuestMapProps {
  playerLevel: number
  currentWorld: string
  completedQuestIds: string[]
  questCountsByWorld: Record<string, number>
  onSelectWorld: (worldId: string) => void
}

const WORLD_POSITIONS = {
  budget_village:   { x: 120, y: 280, pathTo: 'savings_forest' },
  savings_forest:   { x: 260, y: 180, pathTo: 'investment_city' },
  investment_city:  { x: 420, y: 140, pathTo: 'credit_castle' },
  credit_castle:    { x: 560, y: 230, pathTo: 'tax_tower' },
  tax_tower:        { x: 670, y: 150, pathTo: null },
}

const PATHS = [
  { from: 'budget_village',  to: 'savings_forest'  },
  { from: 'savings_forest',  to: 'investment_city' },
  { from: 'investment_city', to: 'credit_castle'   },
  { from: 'credit_castle',   to: 'tax_tower'       },
]

export default function QuestMap({
  playerLevel, currentWorld, completedQuestIds, questCountsByWorld, onSelectWorld,
}: QuestMapProps) {
  const isUnlocked = (world: WorldMeta) => playerLevel >= world.minLevel

  return (
    <div className="rpg-card p-4 overflow-hidden">
      <h3 className="text-white font-bold mb-3 flex items-center gap-2">
        <span>🗺️</span> World Map
      </h3>
      <div className="relative w-full" style={{ paddingBottom: '45%' }}>
        <svg
          viewBox="0 0 800 360"
          className="absolute inset-0 w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Background terrain */}
          <defs>
            <radialGradient id="bgGrad" cx="50%" cy="50%" r="60%">
              <stop offset="0%"   stopColor="#1e3a2e" stopOpacity="1" />
              <stop offset="100%" stopColor="#0f172a" stopOpacity="1" />
            </radialGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="blur"/>
              <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
            </filter>
          </defs>
          <rect width="800" height="360" fill="url(#bgGrad)" rx="12"/>

          {/* Terrain decoration blobs */}
          <ellipse cx="150" cy="300" rx="80" ry="40" fill="#14532d" opacity="0.4"/>
          <ellipse cx="350" cy="200" rx="100" ry="50" fill="#1e3a5f" opacity="0.3"/>
          <ellipse cx="550" cy="270" rx="70" ry="35" fill="#4c1d95" opacity="0.25"/>
          <ellipse cx="700" cy="200" rx="60" ry="50" fill="#7f1d1d" opacity="0.3"/>

          {/* Path connections */}
          {PATHS.map(({ from, to }) => {
            const f = WORLD_POSITIONS[from as keyof typeof WORLD_POSITIONS]
            const t = WORLD_POSITIONS[to as keyof typeof WORLD_POSITIONS]
            const unlocked = isUnlocked(WORLDS.find(w => w.id === to)!)
            return (
              <line
                key={`${from}-${to}`}
                x1={f.x} y1={f.y} x2={t.x} y2={t.y}
                stroke={unlocked ? '#f59e0b' : '#334155'}
                strokeWidth={unlocked ? 3 : 2}
                strokeDasharray={unlocked ? '0' : '8 6'}
                opacity={unlocked ? 0.7 : 0.4}
              />
            )
          })}

          {/* World nodes */}
          {WORLDS.map(world => {
            const pos = WORLD_POSITIONS[world.id as keyof typeof WORLD_POSITIONS]
            if (!pos) return null
            const unlocked = isUnlocked(world)
            const isActive = currentWorld === world.id
            const completed = questCountsByWorld[world.id] ?? 0

            return (
              <motion.g
                key={world.id}
                style={{ cursor: unlocked ? 'pointer' : 'not-allowed' }}
                onClick={() => unlocked && onSelectWorld(world.id)}
                whileHover={unlocked ? { scale: 1.1 } : {}}
                whileTap={unlocked ? { scale: 0.95 } : {}}
              >
                {/* Glow ring for active world */}
                {isActive && (
                  <circle
                    cx={pos.x} cy={pos.y} r={36}
                    fill="none"
                    stroke={world.color}
                    strokeWidth={3}
                    opacity={0.6}
                    filter="url(#glow)"
                  />
                )}

                {/* World circle */}
                <circle
                  cx={pos.x} cy={pos.y} r={28}
                  fill={unlocked ? `${world.color}30` : '#1e293b'}
                  stroke={unlocked ? world.color : '#334155'}
                  strokeWidth={2}
                />

                {/* World icon text */}
                <text
                  x={pos.x} y={pos.y + 2}
                  textAnchor="middle" dominantBaseline="middle"
                  fontSize={unlocked ? 18 : 14}
                  opacity={unlocked ? 1 : 0.3}
                >
                  {world.icon}
                </text>

                {/* Lock icon if locked */}
                {!unlocked && (
                  <text x={pos.x + 18} y={pos.y - 16} fontSize={14}>🔒</text>
                )}

                {/* World name label */}
                <text
                  x={pos.x} y={pos.y + 42}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight={isActive ? 700 : 400}
                  fill={unlocked ? '#f1f5f9' : '#475569'}
                >
                  {world.label}
                </text>

                {/* Quest count badge */}
                {unlocked && completed > 0 && (
                  <>
                    <circle cx={pos.x + 20} cy={pos.y - 18} r={9} fill={world.color}/>
                    <text x={pos.x + 20} y={pos.y - 14} textAnchor="middle" fontSize={9} fill="#0f172a" fontWeight={700}>
                      {completed}
                    </text>
                  </>
                )}

                {/* Min level tooltip */}
                {!unlocked && (
                  <text x={pos.x} y={pos.y + 54} textAnchor="middle" fontSize={8} fill="#64748b">
                    Lv.{world.minLevel} required
                  </text>
                )}
              </motion.g>
            )
          })}
        </svg>
      </div>

      {/* World legend */}
      <div className="flex flex-wrap gap-2 mt-3">
        {WORLDS.map(world => {
          const unlocked = isUnlocked(world)
          return (
            <button
              key={world.id}
              onClick={() => unlocked && onSelectWorld(world.id)}
              disabled={!unlocked}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-all
                ${currentWorld === world.id
                  ? 'text-slate-900 font-bold'
                  : unlocked
                  ? 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'}`}
              style={currentWorld === world.id ? { backgroundColor: world.color } : {}}
            >
              {world.icon}
              <span>{world.label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
