// src/store/gameStore.ts
// Part 2: Global game state with Zustand
// Manages quest state, active mini-game, inventory, and session data

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Character, XPEvent } from '../types/user'
import type { Quest, QuestNode, ChoiceRecord } from '../types/quest'

interface ActiveQuestState {
  quest: Quest
  currentNode: QuestNode
  choicesMade: ChoiceRecord[]
  startedAt: number   // Date.now()
}

interface GameStore {
  // ── Character ───────────────────────────────────────────────────────────────
  character: Character | null
  setCharacter: (character: Character) => void
  updateCharacterXP: (xpEvent: XPEvent) => void
  updateCharacterStat: (stat: string, value: number) => void

  // ── Quest State ─────────────────────────────────────────────────────────────
  activeQuest: ActiveQuestState | null
  completedQuestIds: string[]
  startQuest: (quest: Quest) => void
  advanceNode: (nextNode: QuestNode, choiceRecord: ChoiceRecord) => void
  completeQuest: () => void
  abandonQuest: () => void

  // ── UI State ─────────────────────────────────────────────────────────────────
  currentWorld: string
  setWorld: (world: string) => void
  showAchievementPopup: string | null
  setAchievementPopup: (achievementId: string | null) => void

  // ── Recent XP Events (for XP animation) ─────────────────────────────────────
  recentXPEvents: XPEvent[]
  addXPEvent: (event: XPEvent) => void
  clearXPEvents: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      character: null,
      setCharacter: (character) => set({ character }),

      updateCharacterXP: (xpEvent) => set(state => {
        if (!state.character) return {}
        return {
          character: {
            ...state.character,
            xp: state.character.xp + xpEvent.finalXP,
            level: xpEvent.newLevel ?? state.character.level,
          },
          recentXPEvents: [...state.recentXPEvents, xpEvent].slice(-5),
        }
      }),

      updateCharacterStat: (stat, value) => set(state => {
        if (!state.character) return {}
        return {
          character: {
            ...state.character,
            stats: {
              ...state.character.stats,
              [stat]: Math.min(100, Math.max(1, value)),
            },
          },
        }
      }),

      activeQuest: null,
      completedQuestIds: [],

      startQuest: (quest) => set({
        activeQuest: {
          quest,
          currentNode: quest.nodes[0],
          choicesMade: [],
          startedAt: Date.now(),
        },
      }),

      advanceNode: (nextNode, choiceRecord) => set(state => {
        if (!state.activeQuest) return {}
        return {
          activeQuest: {
            ...state.activeQuest,
            currentNode: nextNode,
            choicesMade: [...state.activeQuest.choicesMade, choiceRecord],
          },
        }
      }),

      completeQuest: () => set(state => {
        if (!state.activeQuest) return {}
        return {
          completedQuestIds: [
            ...state.completedQuestIds,
            state.activeQuest.quest.id,
          ],
          activeQuest: null,
        }
      }),

      abandonQuest: () => set({ activeQuest: null }),

      currentWorld: 'budget_village',
      setWorld: (world) => set({ currentWorld: world }),

      showAchievementPopup: null,
      setAchievementPopup: (achievementId) =>
        set({ showAchievementPopup: achievementId }),

      recentXPEvents: [],
      addXPEvent: (event) =>
        set(state => ({
          recentXPEvents: [...state.recentXPEvents, event].slice(-5),
        })),
      clearXPEvents: () => set({ recentXPEvents: [] }),
    }),
    {
      name: 'zetheta-game-store',
      storage: createJSONStorage(() =>
        typeof window !== 'undefined' ? localStorage : {
          getItem: () => null,
          setItem: () => {},
          removeItem: () => {},
        }
      ),
      // Only persist non-sensitive state
      partialize: (state) => ({
        currentWorld: state.currentWorld,
        completedQuestIds: state.completedQuestIds,
      }),
    }
  )
)
