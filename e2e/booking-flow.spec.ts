import { test, expect } from '@playwright/test';

// Seed test credentials into localStorage before each authenticated test
async function seedAuth(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('mlock_token', 'test-token-integration-2024');
    localStorage.setItem('mlock_uid', '11111111-1111-1111-1111-111111111111');
  });
}

// ─── Landing page ─────────────────────────────────────────────────────────────

test('landing page loads with hero section', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/MLock/);
  await expect(page.locator('h1').first()).toBeVisible();
  await expect(page.getByText('Book a locker', { exact: false }).first()).toBeVisible();
});

test('landing page navigation links are present', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('How it works', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Pricing', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Sign in', { exact: false }).first()).toBeVisible();
});

// ─── Auth ─────────────────────────────────────────────────────────────────────

test('sign in page loads with phone input', async ({ page }) => {
  await page.goto('/auth/signin');
  await expect(page.locator('input[type="tel"], input[placeholder*="phone"], input[placeholder*="number"]').first()).toBeVisible();
});

test('unauthenticated user redirected to sign in from dashboard', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/signin/);
});

// ─── Dashboard ────────────────────────────────────────────────────────────────

test('dashboard loads with wallet balance', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/dashboard');
  await expect(page.getByText('Your dashboard', { exact: false })).toBeVisible();
  await expect(page.getByText('₹460', { exact: true }).first()).toBeVisible({ timeout: 10000 });
});

test('dashboard shows active booking card', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/dashboard');
  await expect(page.getByText('MLK-2606-00000012', { exact: false }).first()).toBeVisible({ timeout: 10000 });
});

// ─── Booking history ──────────────────────────────────────────────────────────

test('booking history page loads with bookings', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/bookings');
  await expect(page.getByText('Booking History', { exact: false })).toBeVisible();
  await expect(page.getByText('MLK-2606-00000012', { exact: false }).first()).toBeVisible({ timeout: 10000 });
});

test('booking card expands on click', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/bookings');
  await page.getByText('MLK-2606-00000012').first().click();
  await expect(page.getByText('Check-in', { exact: false })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Check-out', { exact: false })).toBeVisible();
});

// ─── Wallet ───────────────────────────────────────────────────────────────────

test('wallet page loads with balance', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/wallet');
  await expect(page.getByText('MLock Wallet', { exact: false })).toBeVisible();
  await expect(page.getByText('₹460', { exact: true }).first()).toBeVisible({ timeout: 10000 });
});

test('wallet shows transaction list', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/wallet');
  await expect(page.getByText('Transactions', { exact: false })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('Booking Payment', { exact: false }).first()).toBeVisible();
});

// ─── Profile ──────────────────────────────────────────────────────────────────

test('profile page loads with account sections', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/profile');
  await expect(page.getByText('Profile', { exact: false })).toBeVisible();
  await expect(page.getByText('Sign Out', { exact: false })).toBeVisible({ timeout: 5000 });
  await expect(page.getByText('Delete Account', { exact: false })).toBeVisible();
});

// ─── AI Support ───────────────────────────────────────────────────────────────

test('support chat page loads with assistant', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/support');
  await expect(page.getByText('MLock Assistant', { exact: false })).toBeVisible();
  await expect(page.getByPlaceholder('Ask me anything...', { exact: false })).toBeVisible();
});

test('support chat sends message and receives response', async ({ page }) => {
  await seedAuth(page);
  await page.goto('/support');
  const input = page.getByPlaceholder('Ask me anything...');
  await input.fill('What is my wallet balance?');
  await input.press('Enter');
  await expect(page.getByText('₹460', { exact: false })).toBeVisible({ timeout: 15000 });
});

// ─── Station pages ────────────────────────────────────────────────────────────
// Note: SSR station pages require live API connection — tested manually in Phase 20.6
