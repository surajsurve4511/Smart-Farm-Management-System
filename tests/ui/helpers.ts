/** Shared browser login for disposable test users. Codex, 2026-11-05. */
import { expect, type Page } from '@playwright/test'
export async function signIn(page: Page) {
  await page.goto('/login')
  await page.getByText('Just exploring? Try the demo account').click()
  await page.getByRole('button', { name: 'Use demo credentials' }).click()
  await expect(page.getByLabel('Email address')).toHaveValue('farmer@smartfarm.in')
  await expect(page.getByLabel('Password', { exact: true })).toHaveValue('password123')
  await page.getByRole('button', { name: 'Back to my farm' }).click()
  await expect(page).toHaveURL('/dashboard')
  await expect(page.locator('#workspace-content h1')).toBeVisible()
}
