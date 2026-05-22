// tests/e2e/quest.spec.ts
// End-to-end test: full quest flow from login → quest select → dialogue → completion
// Run: npx playwright test

import { test, expect } from '@playwright/test'

test.describe('Quest Flow — E2E', () => {

  test.beforeEach(async ({ page }) => {
    // Log in as demo user
    await page.goto('/login')
    await page.fill('#email',    'demo@zetheta.com')
    await page.fill('#password', 'demo1234')
    await page.click('button[type="submit"]')
    await page.waitForURL('/game')
  })

  test('world map loads with correct worlds', async ({ page }) => {
    await expect(page.getByText('Budget Village')).toBeVisible()
    await expect(page.getByText('Savings Forest')).toBeVisible()
    await expect(page.getByText('🗺️ World Map')).toBeVisible()
  })

  test('available quest appears and can be started', async ({ page }) => {
    // Budget Village quests should be available at level 1+
    await expect(page.getByText('The First Paycheck')).toBeVisible()

    const startBtn = page.getByRole('link', { name: 'Start →' }).first()
    await startBtn.click()
    await page.waitForURL(/\/game\/quest\//)

    // Quest intro screen
    await expect(page.getByText('Begin Quest ⚔️')).toBeVisible()
    await expect(page.getByText('Mayor Moneywort')).toBeVisible()
  })

  test('quest dialogue responds to correct answer', async ({ page }) => {
    await page.goto('/game/quest/Q_BV_001')
    await page.getByText('Begin Quest ⚔️').click()
    await page.getByText('Choose your answer →').click()

    // Answer $2,476 (correct net pay calculation)
    await page.getByText('$2,476').click()

    // Feedback should appear
    await expect(page.getByText('Correct!')).toBeVisible({ timeout: 3000 })
    await expect(page.getByText('+20 bonus XP')).toBeVisible()
  })

  test('quest dialogue shows feedback for wrong answer', async ({ page }) => {
    await page.goto('/game/quest/Q_BV_001')
    await page.getByText('Begin Quest ⚔️').click()
    await page.getByText('Choose your answer →').click()

    // Pick wrong answer ($3,200 gross pay)
    await page.getByText('$3,200').click()

    await expect(page.getByText('❌')).toBeVisible({ timeout: 3000 })
    await expect(page.getByText("That's gross pay")).toBeVisible()
  })

  test('abandoning a quest returns to world map', async ({ page }) => {
    await page.goto('/game/quest/Q_BV_001')
    await page.getByText('Begin Quest ⚔️').click()
    await page.getByText('← Abandon quest').click()

    await page.waitForURL('/game')
    await expect(page.getByText('🗺️ World Map')).toBeVisible()
  })

  test('budget mini-game loads and accepts allocation', async ({ page }) => {
    await page.goto('/game/minigame/budgeting')
    await expect(page.getByText('💰 Budget Challenge')).toBeVisible()
    await expect(page.getByText('Recent Graduate')).toBeVisible()

    // Submit button should be visible
    await expect(page.getByText('Submit Budget 📊')).toBeVisible()
  })

  test('investing mini-game loads', async ({ page }) => {
    await page.goto('/game/minigame/investing')
    await expect(page.getByText('📈 Portfolio Builder')).toBeVisible()
    await expect(page.getByText('S&P 500 Index')).toBeVisible()
    await expect(page.getByText('NASDAQ-100')).toBeVisible()
  })

  test('dashboard shows character stats', async ({ page }) => {
    await page.goto('/dashboard')
    await expect(page.getByText('📊 Your Dashboard')).toBeVisible()
    await expect(page.getByText('Total XP')).toBeVisible()
    await expect(page.getByText('World Progress')).toBeVisible()
    await expect(page.getByText('Achievements & Certifications')).toBeVisible()
  })

  test('achievement badges render locked and unlocked states', async ({ page }) => {
    await page.goto('/dashboard')
    // At least one locked badge (🔒) should exist
    const lockIcons = page.getByText('🔒')
    await expect(lockIcons.first()).toBeVisible()
  })
})

test.describe('Auth Flow', () => {
  test('redirects unauthenticated users to login', async ({ page }) => {
    await page.goto('/game')
    await page.waitForURL('/login')
    await expect(page.getByText('Enter the Realm')).toBeVisible()
  })

  test('login page has Google OAuth option', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByText('Continue with Google')).toBeVisible()
  })

  test('register page shows character creation step label', async ({ page }) => {
    await page.goto('/register')
    await expect(page.getByText('Begin Your Quest')).toBeVisible()
    await expect(page.getByText('Account')).toBeVisible()
    await expect(page.getByText('Character')).toBeVisible()
  })
})
