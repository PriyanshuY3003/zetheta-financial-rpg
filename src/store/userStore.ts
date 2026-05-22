// src/store/userStore.ts
// Part 2: User/session store — syncs with /api/users on mount

import { create } from 'zustand'
import type { UserProfile } from '../types/user'
import type { UserAchievement } from '../types/quest'

interface UserStore {
  profile: UserProfile | null
  achievements: UserAchievement[]
  isLoading: boolean
  error: string | null

  fetchProfile: () => Promise<void>
  setProfile: (profile: UserProfile) => void
  addAchievement: (achievement: UserAchievement) => void
  reset: () => void
}

export const useUserStore = create<UserStore>((set) => ({
  profile: null,
  achievements: [],
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    set({ isLoading: true, error: null })
    try {
      const res = await fetch('/api/users/me')
      if (!res.ok) throw new Error('Failed to fetch profile')
      const data = await res.json()
      set({ profile: data, isLoading: false })
    } catch (err) {
      set({ error: (err as Error).message, isLoading: false })
    }
  },

  setProfile: (profile) => set({ profile }),

  addAchievement: (achievement) =>
    set(state => ({ achievements: [...state.achievements, achievement] })),

  reset: () => set({ profile: null, achievements: [], isLoading: false, error: null }),
}))
