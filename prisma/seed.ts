// prisma/seed.ts
// Seeds the database with quests and achievement definitions from JSON data files
// Run: npx ts-node prisma/seed.ts

import { PrismaClient } from '@prisma/client'
import questsData     from '../data/curriculum/quest_scenarios.json'
import achievementsData from '../data/achievements/badges_config.json'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Starting database seed...')

  // ── Seed Quests ─────────────────────────────────────────────────────────────
  console.log('📜 Seeding quests...')
  for (const quest of questsData.quests) {
    await prisma.quest.upsert({
      where: { id: quest.id },
      create: {
        id:           quest.id,
        title:        quest.title,
        description:  quest.intro.slice(0, 250),
        world:        quest.world,
        conceptId:    quest.conceptId,
        difficulty:   quest.difficulty as never,
        minLevel:     quest.minLevel,
        xpReward:     quest.xpReward,
        goldReward:   quest.goldReward,
        estimatedMins: quest.estimatedMins,
      },
      update: {
        title:         quest.title,
        xpReward:      quest.xpReward,
        goldReward:    quest.goldReward,
        estimatedMins: quest.estimatedMins,
      },
    })
  }
  console.log(`   ✅ Seeded ${questsData.quests.length} quests`)

  // ── Seed Achievements ────────────────────────────────────────────────────────
  console.log('🏅 Seeding achievements...')
  for (const badge of achievementsData.badges) {
    await prisma.achievement.upsert({
      where: { id: badge.id },
      create: {
        id:              badge.id,
        name:            badge.name,
        description:     badge.description,
        iconPath:        badge.iconPath,
        tier:            badge.tier as never,
        xpBonus:         badge.xpBonus,
        isCertification: badge.isCertification,
      },
      update: {
        name:            badge.name,
        description:     badge.description,
        xpBonus:         badge.xpBonus,
        isCertification: badge.isCertification,
      },
    })
  }
  console.log(`   ✅ Seeded ${achievementsData.badges.length} achievements`)

  // ── Seed Demo User ───────────────────────────────────────────────────────────
  if (process.env.NODE_ENV !== 'production') {
    console.log('👤 Seeding demo user...')
    const bcrypt = await import('bcryptjs')
    const hash = await bcrypt.hash('demo1234', 10)

    const user = await prisma.user.upsert({
      where: { email: 'demo@zetheta.com' },
      create: { name: 'Demo Hero', email: 'demo@zetheta.com', passwordHash: hash },
      update: {},
    })

    const existing = await prisma.character.findUnique({ where: { userId: user.id } })
    if (!existing) {
      await prisma.character.create({
        data: {
          userId:           user.id,
          name:             'Demo Hero',
          class:            'INVESTOR',
          avatarId:         'hero_wizard',
          xp:               2500,
          level:            8,
          gold:             350,
          savingsRate:      28,
          investmentIQ:     42,
          budgetDiscipline: 22,
          creditScore:      680,
          incomeGrowth:     35,
        },
      })
    }
    console.log('   ✅ Demo user: demo@zetheta.com / demo1234')
  }

  console.log('\n🎉 Seed complete!')
}

main()
  .catch(e => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
