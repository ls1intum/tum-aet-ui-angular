import { expect, test } from '@playwright/test';

async function openStory(page: import('@playwright/test').Page, id: string) {
    await page.goto(`./iframe.html?id=${id}&viewMode=story`);
}

test('preserves native controls and distinguishable states in forced-colors mode', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' });

    for (const control of [
        ['forms-checkbox--default', '.tumaet-ui-checkbox-input', '.tumaet-ui-checkbox-box'],
        ['forms-radio-button--default', '.tumaet-ui-radio-button-input', '.tumaet-ui-radio-button-box'],
    ]) {
        await openStory(page, control[0]);
        await expect(page.locator(control[1]).first()).toHaveCSS('opacity', '1');
        await expect(page.locator(control[2]).first()).toHaveCSS('display', 'none');
    }

    await openStory(page, 'forms-toggle-switch--default');
    const toggle = page.getByRole('switch');
    const thumb = toggle.locator('.tumaet-ui-toggle-switch-handle');
    await expect(thumb).toBeVisible();
    const position = (await thumb.boundingBox())!.x;
    await toggle.press('Space');
    await expect(toggle).toBeChecked();
    await expect.poll(async () => (await thumb.boundingBox())?.x).toBeGreaterThan(position);

    await openStory(page, 'forms-select-button--default');
    const selected = page.getByRole('radio', { checked: true });
    const unselected = page.getByRole('radio', { checked: false }).first();
    await expect(selected).toBeVisible();
    // The option's background changes with a transition, so a single read right after it becomes visible can still see the
    // starting colour, which is the same for both states. Retry until the selected state has settled.
    const unselectedBackground = await unselected.evaluate((element) => getComputedStyle(element).backgroundColor);
    await expect.poll(() => selected.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(unselectedBackground);

    await openStory(page, 'feedback-progress-bar--default');
    const progress = page.getByRole('progressbar');
    const value = progress.locator('[data-slot="progress-indicator"]');
    expect(await value.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(
        await progress.locator('[data-slot="progress-track"]').evaluate((element) => getComputedStyle(element).backgroundColor),
    );
});
