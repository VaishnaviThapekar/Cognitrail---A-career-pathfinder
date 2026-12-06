import { test, expect } from '@playwright/test';

test.describe('Cognitrail Live UI Smoke Tests', () => {
  test('renders home, toggles Light/Dark mode, and avoids Quick Dock header overlap', async ({ page }) => {
    const pageErrors = [];
    const consoleErrors = [];

    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto('/');

    // Wait past initial 2s loading splash
    await expect(page.getByText('Architect Your Future.')).toBeVisible({ timeout: 10_000 });

    // Toggle Dark Mode and back to Light Mode
    const darkToggle = page.getByRole('button', { name: 'Toggle dark mode' });
    await darkToggle.click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await darkToggle.click();
    await expect(page.locator('html')).not.toHaveClass(/dark/);

    // Expand Quick Dock and confirm it stays below sticky Header without viewport overflow
    const dockToggle = page.getByRole('button', { name: 'Toggle Quick Navigation Dock' });
    await dockToggle.click();
    const headerBox = await page.locator('header').boundingBox();
    const dockMenu = page.locator('div.max-h-\\[calc\\(100vh-180px\\)\\]');
    await expect(dockMenu).toBeVisible();
    const dockBox = await dockMenu.boundingBox();
    expect(headerBox).not.toBeNull();
    expect(dockBox).not.toBeNull();
    expect(dockBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height - 2);

    // Dismiss Quick Dock with Escape
    await page.keyboard.press('Escape');
    await expect(dockMenu).toBeHidden();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });

  test('supports Hero search, CareerDetailModal tabs, and lazy modal flows', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByText('Architect Your Future.')).toBeVisible({ timeout: 10_000 });

    // Search via Hero search input and open Software Engineer details
    const searchInput = page.locator('form').getByPlaceholder(/Search 150\+ careers/i);
    await searchInput.fill('Software');
    await searchInput.press('Enter');

    await page.getByRole('button', { name: /Software Engineer/i }).first().click();
    const careerHeading = page.locator('#career-modal-title');
    await expect(careerHeading).toBeVisible();
    await expect(page.getByText('Salary Spectrum')).toBeVisible();
    await expect(page.getByText('Entry Age & Timeline')).toBeVisible();

    await page.getByRole('button', { name: /Toolchain Stack/i }).click();
    await page.keyboard.press('Escape');
    await expect(careerHeading).toBeHidden();

    // Open lazy College Finder via desktop Header
    await page.locator('header nav').getByRole('button', { name: 'College Finder' }).click();
    const collegeDialog = page.getByRole('dialog', { name: 'College Finder' });
    await expect(collegeDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(collegeDialog).toBeHidden();

    // Open lazy Skills Gap Analyzer via desktop Header
    await page.locator('header nav').getByRole('button', { name: 'Skills Gap' }).click();
    const skillsDialog = page.getByRole('dialog', { name: 'Skills Gap Analyzer' });
    await expect(skillsDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(skillsDialog).toBeHidden();

    // Open lazy AI Resume & Portfolio Builder via More Tools dropdown
    await page.locator('header nav').getByRole('button', { name: 'More Tools' }).click();
    await page.getByRole('button', { name: /Resume Builder/i }).click();
    const resumeDialog = page.getByRole('dialog', { name: 'AI Resume and Portfolio Generator' });
    await expect(resumeDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(resumeDialog).toBeHidden();

    expect(pageErrors).toEqual([]);
  });
});
