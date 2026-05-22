// src/app/api/analytics/route.ts
// Part 7: Analytics API — user progress time series + cohort aggregations

import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { prisma } from '../../../lib/db'

export async function GET(req: NextRequest) {
  const session = await getServerSession()
  if (!session?.user?.email) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'user'
  const days = parseInt(searchParams.get('days') ?? '30')

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)

  if (type === 'user') {
    const user = await prisma.user.findUnique({ where: { email: session.user.email } })
    if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

    const events = await prisma.analyticsEvent.findMany({
      where: { userId: user.id, occurredAt: { gte: since } },
      orderBy: { occurredAt: 'asc' },
    })

    // Group by day for time series
    const byDay: Record<string, { date: string; xpGained: number; questsCompleted: number; gamesPlayed: number }> = {}
    events.forEach(event => {
      const day = event.occurredAt.toISOString().split('T')[0]
      if (!byDay[day]) byDay[day] = { date: day, xpGained: 0, questsCompleted: 0, gamesPlayed: 0 }
      const payload = event.payload as Record<string, number> | null
      if (event.eventType === 'quest_complete') {
        byDay[day].questsCompleted++
        byDay[day].xpGained += payload?.xpEarned ?? 0
      }
      if (event.eventType === 'minigame_play') {
        byDay[day].gamesPlayed++
      }
    })

    return NextResponse.json({ timeSeries: Object.values(byDay), totalEvents: events.length })
  }

  if (type === 'cohort') {
    // Aggregate stats across all users (for instructor dashboard)
    const [totalUsers, totalQuests, avgLevel, topCharacters] = await Promise.all([
      prisma.character.count(),
      prisma.questCompletion.count(),
      prisma.character.aggregate({ _avg: { level: true } }),
      prisma.character.findMany({
        orderBy: { xp: 'desc' },
        take: 10,
        select: { name: true, class: true, level: true, xp: true, avatarId: true },
      }),
    ])

    const completionsByWorld = await prisma.questCompletion.groupBy({
      by: ['questId'],
      _count: { questId: true },
      _avg: { score: true },
    })

    return NextResponse.json({
      totalUsers,
      totalQuestsCompleted: totalQuests,
      avgLevel: avgLevel._avg.level ?? 1,
      leaderboard: topCharacters,
      completionsByWorld,
    })
  }

  return NextResponse.json({ error: 'Invalid type parameter' }, { status: 400 })
}
