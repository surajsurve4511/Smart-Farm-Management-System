/** Browser behavior checks; database checks use the existing local demo account. Codex, 2026-10-26. */
import { test, expect, type Page } from '@playwright/test'

async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByText('Just exploring? Try the demo account').click()
  const demoButton = page.getByRole('button', { name: 'Use demo credentials' })
  await expect(demoButton).toBeEnabled()
  await demoButton.click()
  await expect(page.getByLabel('Email address')).toHaveValue('farmer@smartfarm.in')
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('password123')
  await page.getByRole('button', { name: 'Back to my farm' }).click()
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByRole('heading', { name: 'Let’s make room for growth.' })).toBeVisible()
}

async function expectNoOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('public pages keep their content and links usable on desktop and mobile', async ({ page }) => {
  await page.goto('/')
  const landingColors = await page.locator('.marketing-page').evaluate(element => ({
    background: getComputedStyle(element).backgroundColor,
    workspaceBackground: getComputedStyle(document.body).backgroundColor,
    primaryAction: getComputedStyle(element.querySelector('a[href="/signup"]')!).backgroundColor,
    workspaceAccent: getComputedStyle(document.documentElement).getPropertyValue('--purple').trim(),
  }))
  expect(landingColors.background).toBe(landingColors.workspaceBackground)
  expect(landingColors.primaryAction).toBe('rgb(112, 80, 219)')
  expect(landingColors.workspaceAccent).toBe('#7050db')
  await expect(page.getByRole('heading', { name: 'Good things are growing.' })).toBeVisible()
  await page.getByRole('link', { name: 'Take a look around' }).click()
  await expect(page).toHaveURL('/#possibilities')
  await expect(page.locator('#possibilities')).toBeInViewport()
  await page.setViewportSize({ width: 390, height: 844 })
  await expectNoOverflow(page)
  await page.getByRole('link', { name: 'Start your farm story' }).click()
  await expect(page).toHaveURL('/signup')
  await expect(page.getByLabel('Your name')).toBeVisible()
  await expectNoOverflow(page)
})

test('registration catches mismatched passwords before submitting', async ({ page }) => {
  await page.goto('/signup')
  await page.getByLabel('Your name').fill('UI Test')
  await page.getByLabel('Email address').fill('ui-test@example.com')
  await page.getByLabel('Password', { exact: true }).fill('first-password')
  await page.getByLabel('Confirm password').fill('second-password')
  await page.getByRole('button', { name: 'Create my workspace' }).click()
  await expect(page.getByText('Your passwords don’t match. Please check them and try again.')).toBeVisible()
  await expect(page).toHaveURL('/signup')
})

test('protected pages redirect and password visibility is user controlled', async ({ page }) => {
  await page.goto('/dashboard')
  await expect(page).toHaveURL('/login')
  await page.getByLabel('Password', { exact: true }).fill('visibility-check')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'password')
})

test('dashboard renders, search navigates, and the chosen theme survives reload', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await signIn(page)
  await expect(page.getByRole('heading', { name: 'Your growing spaces' })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await page.getByRole('textbox', { name: 'Find a farm tool' }).fill('inventory')
  await page.locator('#tool-results').getByRole('link', { name: 'Inventory' }).click()
  await expect(page).toHaveURL('/dashboard/inventory')
  await expect(page.locator('#workspace-content').getByRole('heading', { level: 1 })).toBeVisible()
  expect(errors).toEqual([])
})

test('mobile navigation traps focus, closes with Escape, and opens farm tools', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page)
  await expectNoOverflow(page)
  const opener = page.getByRole('button', { name: 'Open navigation' })
  await opener.click()
  const drawer = page.getByRole('dialog', { name: 'Workspace navigation' })
  await expect(drawer).toBeVisible()
  for (let i = 0; i < 22; i++) await page.keyboard.press('Tab')
  expect(await drawer.evaluate(element => element.contains(document.activeElement))).toBe(true)
  await page.keyboard.press('Escape')
  await expect(drawer).not.toBeVisible()
  await expect(opener).toBeFocused()
  await opener.click()
  await drawer.getByRole('link', { name: 'Farms & plots' }).click()
  await expect(page).toHaveURL('/dashboard/farms')
  await expect(drawer).not.toBeVisible()
  await expect(page.getByRole('heading', { name: /Growing Spaces & Plots|Farms & plots/i })).toBeVisible()
  await expectNoOverflow(page)
  await page.getByRole('button', { name: 'Add Farm', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Register New Farm' })).toBeVisible()
  await expectNoOverflow(page)
})

test('weather failure is explicit and dashboard failures offer a retry', async ({ page }) => {
  await page.route('https://geocoding-api.open-meteo.com/**', route => route.abort())
  await signIn(page)
  await expect(page.getByText('The forecast is taking a rain check.', { exact: false })).toBeVisible()
  await page.route('**/dashboard', route => route.request().method() === 'POST' ? route.abort() : route.continue())
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Your farm overview couldn’t load.' })).toBeVisible()
  await page.unroute('**/dashboard')
  await page.getByRole('button', { name: 'Try again', exact: true }).first().click()
  await expect(page.getByRole('heading', { name: 'Your growing spaces' })).toBeVisible()
})

test('image API rejects anonymous and invalid authenticated requests before analysis', async ({ page }) => {
  const anonymous = await page.request.post('/api/analyze-frame', { data: { image: 'invalid' } })
  expect(anonymous.status()).toBe(401)
  await signIn(page)
  const invalid = await page.request.post('/api/analyze-frame', { data: { image: 'invalid' } })
  expect(invalid.status()).toBe(400)
  const crossOrigin = await page.request.post('/api/analyze-frame', { headers: { origin: 'https://untrusted.example' }, data: { image: 'invalid' } })
  expect(crossOrigin.status()).toBe(403)
})

test('new user completes adaptive onboarding wizard and sees tailored personal plants dashboard', async ({ page }) => {
  const email = `balcony-${Date.now()}@example.com`
  await page.goto('/signup')
  await page.getByLabel('Your name').fill('Balcony Botanist')
  await page.getByLabel('Email address').fill(email)
  await page.getByLabel('Password', { exact: true }).fill('BalconyPass123!')
  await page.getByLabel('Confirm password').fill('BalconyPass123!')
  await page.getByRole('button', { name: 'Create my workspace' }).click()

  // Verify redirection to /onboarding
  await expect(page).toHaveURL('/onboarding')
  await expect(page.getByRole('heading', { name: 'What describes your growing space?' })).toBeVisible()

  // Select Personal Plants & Balcony Garden and advance
  await page.getByText('Personal Plants & Balcony Garden').click()
  await page.getByRole('button', { name: 'Next', exact: true }).click()

  // Step 2: Setup parameters
  await expect(page.getByRole('heading', { name: 'Tell us about your setup' })).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).click()

  // Step 3: Toolset confirmation
  await expect(page.getByRole('heading', { name: 'Review your tailored workspace' })).toBeVisible()
  await page.getByRole('button', { name: 'Launch Workspace' }).click()

  // Verify transition into /dashboard with tailored botanical widgets
  await expect(page).toHaveURL('/dashboard')
  await expect(page.getByText('PERSONAL BOTANICAL CARE, AT A GLANCE')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Nurture every pot and petal.' })).toBeVisible()
  await expect(page.getByText('Potted plants')).toBeVisible()
  await expect(page.getByText('Needs water')).toBeVisible()
})
