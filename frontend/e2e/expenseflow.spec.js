import { test, expect } from '@playwright/test';

test.describe('ExpenseFlow End-to-End Journeys', () => {
  test('unauthenticated users are redirected from protected routes to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/people');
    await expect(page).toHaveURL(/\/login/);

    await page.goto('/budgets');
    await expect(page).toHaveURL(/\/login/);
  });

  test('full personal finance, Rahul partial repayment, budgets, analytics, and mobile viewport flow', async ({ page }) => {
    const email = `e2e_${Date.now()}@example.com`;
    const password = 'Password@123';

    // 1. Register a new user
    await page.goto('/register');
    await page.fill('#reg-name', 'Chakri E2E');
    await page.fill('#reg-email', email);
    await page.fill('#reg-password', password);
    await page.fill('#reg-confirm', password);
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 });
    await expect(page.getByText('Available Balance')).toBeVisible({ timeout: 15000 });

    // 2. Add Income via Dashboard Add Entry modal
    await page.click('#dashboard-add-tx');
    await page.getByRole('button', { name: '↑ Income' }).click();
    await page.fill('#tx-amount', '10000');
    await page.selectOption('#tx-category', 'Salary');
    await page.fill('#tx-desc', 'Monthly Stipend');
    await page.click('button[type="submit"]');
    await expect(page.getByRole('cell', { name: 'Monthly Stipend' })).toBeVisible({ timeout: 10000 });

    // 3. Add Expense
    await page.click('#dashboard-add-tx');
    await page.fill('#tx-amount', '2500');
    await page.selectOption('#tx-category', 'Food');
    await page.fill('#tx-desc', 'Mess Bill');
    await page.click('button[type="submit"]');
    await expect(page.getByRole('cell', { name: 'Mess Bill' })).toBeVisible({ timeout: 10000 });

    // 4. People & Money Tracker: Create Rahul, give ₹2,000, receive ₹700 partial repayment -> ₹1,300 outstanding
    await page.goto('/people');
    await page.click('#add-person-btn');
    await page.fill('#person-name', 'Rahul');
    await page.click('button[type="submit"]');
    await expect(page.getByRole('link', { name: 'Rahul' })).toBeVisible({ timeout: 10000 });

    // Give ₹2,000 to Rahul
    await page.click('#give-money-btn');
    const personSelect = page.locator('#rec-person');
    const rahulOption = await personSelect.locator('option', { hasText: 'Rahul' }).getAttribute('value');
    await personSelect.selectOption(rahulOption);
    await page.fill('#rec-amount', '2000');
    await page.fill('#rec-purpose', 'Trip Split');
    await page.click('button[type="submit"]');
    await expect(page.locator('#total-receivable')).toContainText('₹2,000', { timeout: 10000 });

    // Partial repayment ₹700 from Rahul
    await page.click('#receive-repayment-btn');
    const repSelect = page.locator('#rec-person');
    const rahulRepOpt = await repSelect.locator('option', { hasText: 'Rahul' }).getAttribute('value');
    await repSelect.selectOption(rahulRepOpt);
    await page.fill('#rec-amount', '700');
    await page.click('button[type="submit"]');

    await expect(page.locator('#total-receivable')).toContainText('₹1,300', { timeout: 10000 });
    await page.getByRole('link', { name: 'Rahul' }).click();
    await expect(page.locator('#person-outstanding-receivable')).toContainText('₹1,300', { timeout: 10000 });

    // 5. Create Monthly Budget
    await page.goto('/budgets');
    await page.click('#add-budget-btn');
    await page.selectOption('#budget-category', 'Food');
    await page.fill('#budget-amount', '3000');
    await page.click('button[type="submit"]');
    await expect(page.getByText('83% used', { exact: true })).toBeVisible({ timeout: 10000 });

    // 6. Check Analytics page
    await page.goto('/analytics');
    await expect(page.getByText('Category-wise Spending')).toBeVisible({ timeout: 15000 });
    await expect(page.getByText('Lending & Repayment Trends (6 Months)')).toBeVisible({ timeout: 15000 });

    // 7. Test mobile viewport (bottom nav & quick-add FAB)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard');
    await expect(page.locator('.mobile-bottom-nav')).toBeVisible();
    await expect(page.locator('#quick-add-fab')).toBeVisible();
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
