'use client'
// src/components/game/CharacterCreator.tsx
// Part 2: Character creation wizard — class selection, naming, avatar pick

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { CharacterClass } from '../../types/user'
import { CLASS_STAT_BONUSES } from '../../types/user'

interface ClassConfig {
  id: CharacterClass
  name: string
  subtitle: string
  description: string
  bonusDescription: string
  avatar: string
  color: string
  stats: string[]
}

const CHARACTER_CLASSES: ClassConfig[] = [
  {
    id: 'SAVER',
    name: 'The Saver',
    subtitle: 'Guardian of Gold',
    description: 'Masters the art of living below their means. Excels at budgeting and emergency fund building.',
    bonusDescription: '+20 Savings Rate, +15 Budget Discipline',
    avatar: '/avatars/saver.svg',
    color: '#4CAF50',
    stats: ['Savings Rate ★★★★★', 'Budget Discipline ★★★★☆', 'Investment IQ ★★☆☆☆'],
  },
  {
    id: 'INVESTOR',
    name: 'The Investor',
    subtitle: 'Market Mage',
    description: 'Commands the power of compound interest and market cycles. Sees opportunity in volatility.',
    bonusDescription: '+25 Investment IQ, +15 Income Growth',
    avatar: '/avatars/investor.svg',
    color: '#9C27B0',
    stats: ['Investment IQ ★★★★★', 'Income Growth ★★★★☆', 'Budget Discipline ★★☆☆☆'],
  },
  {
    id: 'BUDGETER',
    name: 'The Budgeter',
    subtitle: 'Discipline Warrior',
    description: 'Knows where every dollar goes. Expert at the 50/30/20 rule and zero-based budgeting.',
    bonusDescription: '+25 Budget Discipline, +15 Savings Rate',
    avatar: '/avatars/budgeter.svg',
    color: '#2196F3',
    stats: ['Budget Discipline ★★★★★', 'Savings Rate ★★★★☆', 'Investment IQ ★★☆☆☆'],
  },
  {
    id: 'ENTREPRENEUR',
    name: 'The Entrepreneur',
    subtitle: 'Income Architect',
    description: 'Builds multiple income streams. Turns skills into revenue and understands business finance.',
    bonusDescription: '+25 Income Growth, +15 Investment IQ',
    avatar: '/avatars/entrepreneur.svg',
    color: '#FF9800',
    stats: ['Income Growth ★★★★★', 'Investment IQ ★★★★☆', 'Savings Rate ★★☆☆☆'],
  },
]

const AVATARS = [
  'hero_default', 'hero_wizard', 'hero_knight', 'hero_rogue',
  'hero_ranger', 'hero_paladin', 'hero_druid', 'hero_monk',
]

interface CharacterCreatorProps {
  onComplete: (data: {
    name: string
    class: CharacterClass
    avatarId: string
  }) => void
}

export default function CharacterCreator({ onComplete }: CharacterCreatorProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [selectedClass, setSelectedClass] = useState<CharacterClass | null>(null)
  const [characterName, setCharacterName] = useState('')
  const [selectedAvatar, setSelectedAvatar] = useState('hero_default')
  const [nameError, setNameError] = useState('')

  const handleClassSelect = (cls: CharacterClass) => {
    setSelectedClass(cls)
    setStep(2)
  }

  const handleNameSubmit = () => {
    const trimmed = characterName.trim()
    if (trimmed.length < 2) {
      setNameError('Name must be at least 2 characters')
      return
    }
    if (trimmed.length > 24) {
      setNameError('Name must be 24 characters or less')
      return
    }
    setNameError('')
    setStep(3)
  }

  const handleComplete = () => {
    if (!selectedClass) return
    onComplete({ name: characterName.trim(), class: selectedClass, avatarId: selectedAvatar })
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 flex items-center justify-center p-6">
      <div className="w-full max-w-4xl">

        {/* Progress steps */}
        <div className="flex items-center justify-center gap-4 mb-10">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold transition-all
                ${step >= s ? 'bg-amber-400 text-slate-900' : 'bg-slate-700 text-slate-400'}`}>
                {s}
              </div>
              {s < 3 && <div className={`w-16 h-0.5 ${step > s ? 'bg-amber-400' : 'bg-slate-700'}`} />}
            </div>
          ))}
        </div>

        <AnimatePresence mode="wait">

          {/* Step 1: Choose Class */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <h1 className="text-3xl font-bold text-white text-center mb-2">Choose Your Class</h1>
              <p className="text-slate-400 text-center mb-8">Your class shapes your starting stats and learning path</p>
              <div className="grid grid-cols-2 gap-4">
                {CHARACTER_CLASSES.map((cls) => (
                  <button
                    key={cls.id}
                    onClick={() => handleClassSelect(cls.id)}
                    className="bg-slate-800 border border-slate-700 hover:border-amber-400 rounded-2xl p-6 text-left transition-all duration-200 hover:scale-105 group"
                  >
                    <div className="text-4xl mb-3">{cls.avatar.includes('svg') ? '⚔️' : '🛡️'}</div>
                    <div className="font-bold text-white text-lg">{cls.name}</div>
                    <div className="text-xs font-medium mb-2" style={{ color: cls.color }}>{cls.subtitle}</div>
                    <p className="text-slate-400 text-sm mb-3">{cls.description}</p>
                    <div className="text-xs text-amber-400 font-mono">{cls.bonusDescription}</div>
                    <div className="mt-3 space-y-1">
                      {cls.stats.map(s => (
                        <div key={s} className="text-xs text-slate-500">{s}</div>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {/* Step 2: Name your character */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-md mx-auto">
              <h1 className="text-3xl font-bold text-white text-center mb-2">Name Your Hero</h1>
              <p className="text-slate-400 text-center mb-8">This is the name the world of finance will know you by</p>
              <div className="bg-slate-800 rounded-2xl p-6">
                <label className="block text-slate-300 text-sm font-medium mb-2">Character Name</label>
                <input
                  type="text"
                  value={characterName}
                  onChange={(e) => setCharacterName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
                  placeholder="Enter a name..."
                  maxLength={24}
                  className="w-full bg-slate-700 text-white rounded-xl px-4 py-3 text-lg border border-slate-600 focus:border-amber-400 focus:outline-none transition-colors"
                />
                {nameError && <p className="text-red-400 text-sm mt-2">{nameError}</p>}
                <p className="text-slate-500 text-xs mt-2">{characterName.length}/24 characters</p>
                <button
                  onClick={handleNameSubmit}
                  disabled={characterName.trim().length < 2}
                  className="mt-4 w-full bg-amber-400 hover:bg-amber-300 disabled:bg-slate-600 disabled:cursor-not-allowed text-slate-900 font-bold py-3 rounded-xl transition-colors"
                >
                  Continue →
                </button>
              </div>
              <button onClick={() => setStep(1)} className="mt-4 w-full text-slate-500 hover:text-slate-300 text-sm transition-colors">
                ← Change class
              </button>
            </motion.div>
          )}

          {/* Step 3: Choose Avatar */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }} className="max-w-lg mx-auto">
              <h1 className="text-3xl font-bold text-white text-center mb-2">Choose Your Avatar</h1>
              <p className="text-slate-400 text-center mb-8">Pick the face that will represent you on your financial journey</p>
              <div className="grid grid-cols-4 gap-3 mb-6">
                {AVATARS.map((avatar) => (
                  <button
                    key={avatar}
                    onClick={() => setSelectedAvatar(avatar)}
                    className={`aspect-square rounded-xl border-2 flex items-center justify-center text-3xl transition-all
                      ${selectedAvatar === avatar
                        ? 'border-amber-400 bg-amber-400/10 scale-105'
                        : 'border-slate-700 bg-slate-800 hover:border-slate-500'}`}
                  >
                    🧙
                  </button>
                ))}
              </div>
              <div className="bg-slate-800 rounded-2xl p-4 mb-4 text-center">
                <div className="text-slate-400 text-sm">Your character</div>
                <div className="text-white font-bold text-xl mt-1">{characterName}</div>
                <div className="text-amber-400 text-sm">{CHARACTER_CLASSES.find(c => c.id === selectedClass)?.name}</div>
              </div>
              <button
                onClick={handleComplete}
                className="w-full bg-amber-400 hover:bg-amber-300 text-slate-900 font-bold py-4 rounded-xl text-lg transition-colors"
              >
                🗺️ Begin Your Journey!
              </button>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  )
}
