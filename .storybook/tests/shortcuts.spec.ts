import { expect, test } from '@playwright/test';

test('a menu command and its shortcut change the same exercise panel', async ({ page }) => {
    await page.goto('./iframe.html?id=navigation-menu--command-shortcuts&viewMode=story');
    const trigger = page.getByRole('button', { name: 'Exercise help' });
    await trigger.focus();
    await page.keyboard.press('Alt+Shift+h');
    await expect(page.getByRole('status')).toHaveText('Hints');
    await expect(trigger).toBeFocused();
    await expect(page.getByRole('menu')).toBeHidden();
    await trigger.click();
    const instructions = page.getByRole('menuitem', { name: /Show instructions/ });
    await expect(instructions).toHaveAttribute('aria-keyshortcuts', /Alt\+Shift\+i/i);
    await instructions.click();
    await expect(page.getByRole('status')).toHaveText('Instructions');
    await expect(trigger).toBeFocused();
});

test('opens the rubric by shortcut and reaches the last action on a short screen', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 300 });
    await page.goto('./iframe.html?id=overlays-dialog--scrolling-rubric&viewMode=story');
    const trigger = page.getByRole('button', { name: 'Grading rubric' });
    await trigger.hover();
    const hint = page.getByRole('tooltip');
    await expect(hint.locator('kbd')).toContainText(/G/i);
    await page.keyboard.press('Alt+Shift+g');
    const dialog = page.getByRole('dialog', { name: 'Binary search · 10 points' });
    await expect(dialog).toBeFocused();
    await expect(hint).toBeHidden();
    await expect(dialog.getByRole('heading')).toBeInViewport();
    const close = dialog.getByRole('button', { name: 'Back to grading' });
    await expect(close).not.toBeInViewport();
    await page.keyboard.press('Tab');
    await expect(close).toBeFocused();
    await expect(close).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Enter');
    await expect(trigger).toBeFocused();
});
