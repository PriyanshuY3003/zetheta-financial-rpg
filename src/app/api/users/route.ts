// src/app/api/users/route.ts
// Part 2: Character progression API endpoints

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '../../../lib/db'
import { levelFromXP, xpForLevel } from '../../../lib/gameUtils'
import { CLASS_STAT_BONUSES } from '../../../types/user'

export async function GET(req: NextRequest) {
  const session = await getServerSession()
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: {
      character: {
        include: {
          questCompletions: { orderBy: { completedAt: 'desc' }, take: 10 },
          achievements: { include: { achievement: true } },
        },
      },
    },
  })

  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  return NextResponse.json(user)
}

export async function POST(req: NextRequest) {
  // Create a new character after registration
  const session = await getServerSession()
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const { name, class: charClass, avatarId } = body

  if (!name || !charClass) {
    return NextResponse.json({ error: 'name and class are required' }, { status: 400 })
  }

  const user = await prisma.user.findUnique({ where: { email: session.user.email } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const bonuses = CLASS_STAT_BONUSES[charClass as keyof typeof CLASS_STAT_BONUSES] ?? {}

  const character = await prisma.character.create({
    data: {
      userId: user.id,
      name,
      class: charClass,
      avatarId: avatarId ?? 'hero_default',
      savingsRate:      (bonuses.savingsRate      ?? 10),
      investmentIQ:     (bonuses.investmentIQ     ?? 10),
      budgetDiscipline: (bonuses.budgetDiscipline  ?? 10),
      creditScore:      (bonuses.creditScore       ?? 600),
      incomeGrowth:     (bonuses.incomeGrowth      ?? 10),
    },
  })

  // Log analytics event
  await prisma.analyticsEvent.create({
    data: {
      userId: user.id,
      eventType: 'character_created',
      entityId: character.id,
      payload: { charClass, avatarId },
    },
  })

  return NextResponse.json(character, { status: 201 })
}

export async function PATCH(req: NextRequest) {
  // Update XP, level, gold after quest completion
  const session = await getServerSession()
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const body = await req.json()
  const { xpGained, goldGained, statBoosts } = body

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { character: true },
  })

  if (!user?.character) return NextResponse.json({ error: 'Character not found' }, { status: 404 })

  const newXP = user.character.xp + (xpGained ?? 0)
  const newLevel = levelFromXP(newXP)
  const leveledUp = newLevel > user.character.level

  const updated = await prisma.character.update({
    where: { id: user.character.id },
    data: {
      xp: newXP,
      level: newLevel,
      gold: { increment: goldGained ?? 0 },
      ...(statBoosts?.savingsRate      ? { savingsRate:      { increment: statBoosts.savingsRate } }      : {}),
      ...(statBoosts?.investmentIQ     ? { investmentIQ:     { increment: statBoosts.investmentIQ } }     : {}),
      ...(statBoosts?.budgetDiscipline ? { budgetDiscipline: { increment: statBoosts.budgetDiscipline } } : {}),
      ...(statBoosts?.incomeGrowth     ? { incomeGrowth:     { increment: statBoosts.incomeGrowth } }     : {}),
    },
  })

  if (leveledUp) {
    await prisma.analyticsEvent.create({
      data: {
        userId: user.id,
        eventType: 'level_up',
        payload: { fromLevel: user.character.level, toLevel: newLevel, totalXP: newXP },
      },
    })
  }

  return NextResponse.json({ character: updated, leveledUp, newLevel })
}
