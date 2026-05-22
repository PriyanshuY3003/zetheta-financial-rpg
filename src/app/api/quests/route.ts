// src/app/api/quests/route.ts
// Part 3: Quest engine API — list quests, complete quests

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '../../../lib/db'
import { getAvailableQuests, getAllQuests, scoreQuest, buildCompletion } from '../../../lib/questEngine'
import { checkAchievements } from '../../../lib/achievementEngine'
import type { DifficultyTier } from '../../../types/user'

// GET /api/quests — return quests available for the current player
export async function GET(req: NextRequest) {
  const session = await getServerSession()
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      character: {
        include: { questCompletions: { select: { questId: true } } },
      },
    },
  })

  if (!user?.character) return NextResponse.json({ error: 'Character not found' }, { status: 404 })

  const completedIds = user.character.questCompletions.map(qc => qc.questId)
  const available = getAvailableQuests(user.character.level, completedIds)

  // Merge completion status from DB
  const allQuests = getAllQuests().map(q => ({
    ...q,
    status: completedIds.includes(q.id) ? 'COMPLETED'
           : available.find(a => a.id === q.id) ? 'AVAILABLE'
           : 'LOCKED',
  }))

  return NextResponse.json({ quests: allQuests, completedIds })
}

// POST /api/quests/complete — record quest completion and award XP
export async function POST(req: NextRequest) {
  const session = await getServerSession()
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { questId, choicesMade, timeTakenSecs, playerTier } = body

  if (!questId || !choicesMade || timeTakenSecs === undefined) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      character: {
        include: {
          questCompletions: { select: { questId: true } },
          achievements: { select: { achievementId: true } },
        },
      },
    },
  })

  if (!user?.character) return NextResponse.json({ error: 'Character not found' }, { status: 404 })

  const { getAllQuests: getAll } = await import('../../../lib/questEngine')
  const quest = getAll().find(q => q.id === questId)
  if (!quest) return NextResponse.json({ error: 'Quest not found' }, { status: 404 })

  const completion = buildCompletion(
    user.character.id, quest, choicesMade, timeTakenSecs, playerTier as DifficultyTier
  )

  // Upsert completion (keep best score)
  const existing = await prisma.questCompletion.findUnique({
    where: { characterId_questId: { characterId: user.character.id, questId } },
  })

  let savedCompletion
  if (!existing || completion.score > existing.score) {
    savedCompletion = await prisma.questCompletion.upsert({
      where: { characterId_questId: { characterId: user.character.id, questId } },
      create: { ...completion, choicesMade: choicesMade as object },
      update: { ...completion, choicesMade: choicesMade as object },
    })

    // Award XP and gold
    await prisma.character.update({
      where: { id: user.character.id },
      data: {
        xp:   { increment: completion.xpEarned },
        gold: { increment: completion.goldEarned },
      },
    })
  }

  // Check for new achievements
  const completedQuestIds = user.character.questCompletions.map(q => q.questId)
  if (!completedQuestIds.includes(questId)) completedQuestIds.push(questId)

  const newAchievementIds = checkAchievements({
    character: { ...user.character, xp: user.character.xp + completion.xpEarned, stats: {
      savingsRate: user.character.savingsRate,
      investmentIQ: user.character.investmentIQ,
      budgetDiscipline: user.character.budgetDiscipline,
      creditScore: user.character.creditScore,
      incomeGrowth: user.character.incomeGrowth,
    } } as never,
    completedQuestIds,
    completedWorldIds: [],
    correctStreak: choicesMade.filter((c: { correct: boolean }) => c.correct).length,
    lastQuestTimeRatio: timeTakenSecs / (quest.estimatedMins * 60),
    miniGameScores: {},
    miniGameReturns: {},
    unlockedAchievementIds: user.character.achievements.map(a => a.achievementId),
  })

  // Unlock new achievements
  for (const achievementId of newAchievementIds) {
    await prisma.userAchievement.create({
      data: { characterId: user.character.id, achievementId },
    }).catch(() => {}) // ignore duplicate
  }

  // Log analytics
  await prisma.analyticsEvent.create({
    data: {
      userId: user.id,
      eventType: 'quest_complete',
      entityId: questId,
      payload: { score: completion.score, xpEarned: completion.xpEarned, timeTakenSecs },
    },
  })

  return NextResponse.json({
    completion: savedCompletion ?? existing,
    xpEarned: completion.xpEarned,
    goldEarned: completion.goldEarned,
    newAchievementIds,
  })
}
