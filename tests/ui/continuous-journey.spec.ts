/** One visible authenticated journey across the main workspace, with one login and one browser page. */
import { test, expect } from '@playwright/test'
import { signIn } from './helpers'

test('continuous demo-farmer journey keeps one session across workspace flows', async ({ page }) => {
  test.setTimeout(300_000)
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))

  await test.step('sign in once and reach the farm overview', async () => {
    await signIn(page)
    await expect(page.getByRole('heading', { name: 'Your growing spaces' })).toBeVisible()
  })

  await test.step('search, theme, and reload preserve the workspace session', async () => {
    await page.getByRole('button', { name: 'Switch to dark theme' }).click()
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.getByRole('button', { name: 'Switch to light theme' }).click()
    await page.getByRole('textbox', { name: 'Find a farm tool' }).fill('inventory')
    await page.locator('#tool-results').getByRole('link', { name: 'Inventory' }).click()
    await expect(page).toHaveURL('/dashboard/inventory')
    await expect(page.locator('#workspace-content').getByRole('heading', { level: 1 })).toBeVisible()
  })

  await test.step('create, reload, and remove a farm and plot', async () => {
    await page.goto('/dashboard/farms')
    await page.getByRole('button', { name: 'Add Farm', exact: true }).click()
    await page.getByPlaceholder('e.g. Green Valley Sector 1').fill('Continuous Journey Farm')
    await page.getByPlaceholder('e.g. 15.5').fill('4')
    await page.getByRole('button', { name: /Create Farm/ }).click()
    await expect(page.getByRole('heading', { name: /^Continuous Journey Farm/ })).toBeVisible()
    await page.reload()

    const card = page.locator('div').filter({
      has: page.getByRole('heading', { name: /^Continuous Journey Farm/ }),
    }).filter({ has: page.getByRole('button', { name: 'Add Plot', exact: true }) }).last()
    await card.getByRole('button', { name: 'Add Plot', exact: true }).click()
    await page.getByPlaceholder('e.g. North Acre Wheat Block').fill('Continuous Journey Plot')
    await page.getByPlaceholder('e.g. 4.0').fill('2')
    await page.getByRole('button', { name: 'Add Plot', exact: true }).last().click()
    await expect(page.getByText('Continuous Journey Plot', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByText('Continuous Journey Plot', { exact: true })).toBeVisible()
    page.once('dialog', dialog => dialog.accept())
    await card.getByTitle('Delete Farm').click()
    await expect(page.getByRole('heading', { name: /^Continuous Journey Farm/ })).toHaveCount(0)
    await page.reload()
    await expect(page.getByText('Continuous Journey Plot', { exact: true })).toHaveCount(0)
  })

  await test.step('save and reload an inventory item', async () => {
    await page.goto('/dashboard/inventory')
    await page.getByRole('button', { name: 'Add Item', exact: true }).click()
    await page.getByPlaceholder('e.g. DAP Fertilizer').fill('Continuous Journey Seed')
    await page.getByPlaceholder('50', { exact: true }).fill('5')
    await page.getByPlaceholder('1200').fill('100')
    await page.getByRole('button', { name: 'Add Item', exact: true }).last().click()
    await expect(page.getByText('Continuous Journey Seed', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByText('Continuous Journey Seed', { exact: true })).toBeVisible()
    const row = page.getByRole('row').filter({ hasText: 'Continuous Journey Seed' })
    page.once('dialog', dialog => dialog.accept())
    await row.getByRole('button').click()
    await expect(page.getByText('Continuous Journey Seed', { exact: true })).toHaveCount(0)
  })

  await test.step('save the farmer profile and verify it after reload', async () => {
    await page.goto('/dashboard/settings')
    await page.getByPlaceholder('Your village').fill('Continuous Journey Village')
    await page.getByRole('button', { name: /Save Changes|Save Profile/ }).click()
    await expect(page.getByText(/saved successfully/i)).toBeVisible()
    await page.reload()
    await expect(page.getByPlaceholder('Your village')).toHaveValue('Continuous Journey Village')
  })

  await test.step('visit core feature screens without signing in again', async () => {
    for (const route of ['daily-log', 'ai-chat', 'crop-guidance', 'crop-guidance/wheat', 'market', 'yield', 'schemes', 'ai-video', 'digital-twin', 'nano-management']) {
      await page.goto(`/dashboard/${route}`)
      await expect(page).toHaveURL(`/dashboard/${route}`)
      await expect(page.locator('#workspace-content').getByRole('heading').first()).toBeVisible({ timeout: 60_000 })
      await expect(page.locator('#workspace-content')).not.toBeEmpty()
    }
  })

  await test.step('optionally run the live image-to-RAG journal flow in this same session', async () => {
    if (process.env.RUN_GEMINI_UI !== '1' && process.env.RUN_LOCAL_RAG_UI !== '1') return
    const observation = `Continuous session RAG observation ${Date.now()}`
    await page.goto('/dashboard/daily-log')
    await page.getByRole('button', { name: /Test Wheat Plot/ }).click()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByPlaceholder('Any additional observations...').fill(observation)
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Use provided pomegranate leaf demo' }).click()
    await expect(page.getByAltText('Selected farm image 1')).toBeVisible()
    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await page.getByRole('button', { name: 'Submit & Analyze', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Analysis Complete', exact: true })).toBeVisible({ timeout: 270_000 })
    await expect(page.getByText('Stored in the farm knowledge base', { exact: true })).toBeVisible()
    await page.reload()
    await page.getByRole('button', { name: /History/ }).click()
    await expect(page.getByText(observation, { exact: true })).toBeVisible()
  })

  expect(errors).toEqual([])
})
