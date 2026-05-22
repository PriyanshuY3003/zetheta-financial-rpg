// src/app/api/achievements/route.ts
// Part 6: Achievement endpoints — list user achievements, check for new ones

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '../auth/[...nextauth]/route'
import { prisma } from '../../../lib/db'
import { checkAchievements, getAllAchievements } from '../../../lib/achievementEngine'

// GET /api/achievements — return all achievements with unlock status for current user
export async function GET(_req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      character: {
        include: {
          achievements: {
            include: { achievement: true },
            orderBy: { unlockedAt: 'desc' },
          },
          questCompletions: { select: { questId: true, score: true } },
        },
      },
    },
  })

  if (!user?.character) return NextResponse.json({ error: 'Character not found' }, { status: 404 })

  const allAchievements = getAllAchievements()
  const unlockedIds = new Set(user.character.achievements.map(a => a.achievementId))

  const enriched = allAchievements.map(achievement => ({
    ...achievement,
    unlocked: unlockedIds.has(achievement.id),
    unlockedAt: user.character!.achievements.find(a => a.achievementId === achievement.id)?.unlockedAt ?? null,
  }))

  return NextResponse.json({
    achievements: enriched,
    totalUnlocked: unlockedIds.size,
    totalAvailable: allAchievements.length,
    certifications: enriched.filter(a => a.isCertification && a.unlocked),
  })
}

// POST /api/achievements/check — evaluate badge conditions against current user state
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      character: {
        include: {
          achievements: { select: { achievementId: true } },
          questCompletions: { select: { questId: true } },
          miniGameSessions: { select: { gameType: true, score: true }, orderBy: { playedAt: 'desc' } },
        },
      },
    },
  })

  if (!user?.character) return NextResponse.json({ error: 'Character not found' }, { status: 404 })

  const char = user.character
  const completedQuestIds = char.questCompletions.map(q => q.questId)
  const unlockedIds       = char.achievements.map(a => a.achievementId)

  // Compute best mini-game scores per type
  const miniGameScores: Record<string, number> = {}
  char.miniGameSessions.forEach(s => {
    if (!miniGameScores[s.gameType] || s.score > miniGameScores[s.gameType]) {
      miniGameScores[s.gameType] = s.score
    }
  })

  const newIds = checkAchievements({
    character: {
      id: char.id, userId: user.id, name: char.name,
      class: char.class, avatarId: char.avatarId,
      xp: char.xp, level: char.level, gold: char.gold,
      currentWorld: char.currentWorld,
      stats: {
        savingsRate: char.savingsRate, investmentIQ: char.investmentIQ,
        budgetDiscipline: char.budgetDiscipline, creditScore: char.creditScore,
        incomeGrowth: char.incomeGrowth,
      },
      currentDifficulty: char.currentDifficulty,
      successStreak: char.successStreak,
      recentSuccessRate: char.recentSuccessRate,
      createdAt: char.createdAt.toISOString(),
      updatedAt: char.updatedAt.toISOString(),
    },
    completedQuestIds,
    completedWorldIds: [],
    correctStreak: char.successStreak,
    miniGameScores,
    miniGameReturns: {},
    unlockedAchievementIds: unlockedIds,
  })

  // Persist new achievements
  const created = await Promise.all(
    newIds.map(achievementId =>
      prisma.userAchievement.create({
        data: { characterId: char.id, achievementId },
        include: { achievement: true },
      }).catch(() => null)
    )
  )

  const unlocked = created.filter(Boolean)

  // Log analytics for each new achievement
  for (const ua of unlocked) {
    if (!ua) continue
    await prisma.analyticsEvent.create({
      data: {
        userId: user.id,
        eventType: 'achievement_unlock',
        entityId: ua.achievementId,
        payload: { tier: ua.achievement.tier, xpBonus: ua.achievement.xpBonus },
      },
    })

    // Award bonus XP
    if (ua.achievement.xpBonus > 0) {
      await prisma.character.update({
        where: { id: char.id },
        data: { xp: { increment: ua.achievement.xpBonus } },
      })
    }
  }

  return NextResponse.json({
    newlyUnlocked: unlocked.map(ua => ua?.achievement),
    count: unlocked.length,
  })
}
