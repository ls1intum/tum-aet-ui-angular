import { expect, test } from '@playwright/test';

test('links the published library and supplies forms, overlays, icons, typography and themes without a host reset', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    const trigger = page.getByRole('button', { name: 'Open dialog' });
    await expect(trigger).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Accept terms' }).check();
    await expect(trigger).toBeEnabled();
    const typography = await trigger.evaluate((button) => {
        const style = getComputedStyle(button);
        return { fontFamily: style.fontFamily, lineHeight: style.lineHeight };
    });
    await trigger.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Published package' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Close' })).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Close' }).locator('svg')).toBeVisible();
    const content = dialog.getByText('Rendered from the npm tarball.');
    await expect(content).toHaveCSS('font-family', typography.fontFamily);
    await expect(content).toHaveCSS('line-height', typography.lineHeight);
    await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCSS('font-family', typography.fontFamily);
    await page.evaluate(() => document.documentElement.style.setProperty('--tumaet-ui-font-family', 'monospace'));
    await expect(content).toHaveCSS('font-family', 'monospace');
    await expect(dialog.getByRole('button', { name: 'Close' })).toHaveCSS('font-family', 'monospace');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await page.getByRole('combobox', { name: 'Role' }).click();
    await expect(page.getByRole('option', { name: 'Student', exact: true })).toHaveCSS('font-family', 'monospace');
    await expect(page.getByRole('combobox', { name: 'Filter options' })).toHaveCSS('font-family', 'monospace');
    await page.getByRole('option', { name: 'Instructor', exact: true }).click();
    await expect(page.getByRole('combobox', { name: 'Role' })).toHaveText('Instructor');
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light');
    const lightBackground = await trigger.evaluate((button) => getComputedStyle(button).backgroundColor);
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'dark'));
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
    await expect(trigger).not.toHaveCSS('background-color', lightBackground);
    const darkBackground = await trigger.evaluate(async (button) => {
        await Promise.all(button.getAnimations().map((animation) => animation.finished));
        return getComputedStyle(button).backgroundColor;
    });
    await page.evaluate(() => document.documentElement.style.setProperty('--tumaet-ui-primary-color', 'rgb(12, 34, 56)'));
    await expect(trigger).toHaveCSS('background-color', darkBackground);
    await page.evaluate(() => {
        document.documentElement.style.setProperty('--tumaet-ui-button-primary-background', 'rgb(12, 34, 56)');
        document.documentElement.style.setProperty('--tumaet-ui-button-primary-contrast', 'rgb(240, 248, 255)');
    });
    await expect(trigger).toHaveCSS('background-color', 'rgb(12, 34, 56)');
    await expect(trigger).toHaveCSS('color', 'rgb(240, 248, 255)');
    await expect(page.locator('html')).toHaveCSS('--tumaet-ui-primary-color', 'rgb(12, 34, 56)');
    expect(errors).toEqual([]);
});

test('uses SDK menu and tab parts from the secondary and root entry points', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');

    const trigger = page.getByRole('button', { name: 'Course actions' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Add students' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.getByText('Chosen: tutors')).toBeVisible();
    await expect(trigger).toBeFocused();

    const overview = page.getByRole('tab', { name: 'Overview' });
    await expect(overview).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveText('Overview panel');
    await overview.focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true');
    // The outgoing panel stays inert during the crossfade. Only the new panel should remain.
    await expect(page.getByRole('tabpanel')).toHaveText(['Settings panel']);
    expect(errors).toEqual([]);
});

test('applies the app accent to the selected tab only inside the AET theme', async ({ page }) => {
    await page.goto('/');
    const accent = 'rgb(89, 24, 160)';
    const body = page.locator('body');
    await body.evaluate((element, color) => element.style.setProperty('--tumaet-ui-accent-color', color), accent);
    const overview = page.getByRole('tab', { name: 'Overview' });
    const settings = page.getByRole('tab', { name: 'Settings' });
    await expect(overview).toHaveCSS('border-bottom-color', accent);
    await settings.click();
    await expect(settings).toHaveCSS('border-bottom-color', accent);
    await expect(overview).not.toHaveCSS('border-bottom-color', accent);
    await body.evaluate((element) => element.removeAttribute('data-tumaet'));
    await expect(settings).not.toHaveCSS('border-bottom-color', accent);
    await expect(page.getByRole('tabpanel')).toHaveText(['Settings panel']);
});

test('Escape dismisses help without discarding the dialog draft', async ({ page, browserName }) => {
    await page.goto('/');
    await page.getByRole('checkbox', { name: 'Accept terms' }).check();
    const opener = page.getByRole('button', { name: 'Open dialog' });
    await expect(opener).toBeEnabled();
    await opener.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Published package' });
    const title = dialog.getByRole('textbox', { name: 'Title' });
    await title.fill('Algorithms');
    // macOS WebKit reserves plain Tab for text controls by default.
    await page.keyboard.press(browserName === 'webkit' && process.platform === 'darwin' ? 'Alt+Tab' : 'Tab');
    const help = dialog.getByRole('button', { name: 'Title help' });
    await expect(help).toBeFocused();
    const tooltip = page.getByRole('tooltip');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toHaveAttribute('data-side', /^(top|bottom)$/);
    await expect(tooltip).toHaveCSS('position', 'fixed');
    await expect(help).toHaveAccessibleDescription('Use the name shown in the course catalog.');
    await page.keyboard.press('Escape');
    await expect(tooltip).toBeHidden();
    await expect(help).toBeFocused();
    await expect(title).toHaveValue('Algorithms');
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
});

for (const { name, selection, protectedDialog } of [
    { name: 'Format', selection: 'PDF' },
    { name: 'Lecture', selection: 'Week 1' },
    { name: 'Groups', selection: 'A' },
    { name: 'Format', selection: 'PDF', protectedDialog: true },
]) {
    test(`Escape closes only the open ${name} list in a ${protectedDialog ? 'protected' : 'dismissible'} dialog`, async ({ page }) => {
        await page.goto('/');
        await page.getByRole('checkbox', { name: 'Accept terms' }).check();
        if (protectedDialog) {
            await page.getByRole('checkbox', { name: 'Close dialog on Escape' }).uncheck();
        }
        const opener = page.getByRole('button', { name: 'Open dialog' });
        await expect(opener).toBeEnabled();
        await opener.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'Published package' });
        const title = dialog.getByRole('textbox', { name: 'Title' });
        await title.fill('Draft');
        const trigger = dialog.getByRole('combobox', { name, exact: true });
        await trigger.press('Enter');
        const list = page.getByRole('listbox', { name });
        await expect(list).toBeVisible();
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        if (name === 'Lecture') {
            const filter = page.getByRole('combobox', { name: 'Filter lectures' });
            await expect(filter).toBeFocused();
            await page.keyboard.type('2');
            await expect(list.getByRole('option')).toHaveText(['Week 2']);
        } else {
            await expect(trigger).toBeFocused();
            await page.keyboard.press('ArrowDown');
        }

        await page.keyboard.press('Escape');
        await expect(list).toBeHidden();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect(dialog).toBeVisible();
        await expect(trigger).toBeFocused();
        await expect(trigger).toHaveText(selection);
        await expect(title).toHaveValue('Draft');

        await page.keyboard.press('Escape');
        if (protectedDialog) {
            await expect(dialog).toBeVisible();
            await expect(trigger).toBeFocused();
            await dialog.getByRole('button', { name: 'Close' }).click();
        }
        await expect(dialog).toBeHidden();
        await expect(opener).toBeFocused();
    });
}

for (const input of ['keyboard', 'pointer']) {
    test(`commits the chosen reviewer from nested search results by ${input}`, async ({ page }) => {
        await page.goto('/');
        await page.getByRole('checkbox', { name: 'Accept terms' }).check();
        await page.getByRole('button', { name: 'Open dialog' }).click();
        const dialog = page.getByRole('dialog', { name: 'Published package' });
        const search = dialog.getByRole('combobox', { name: 'Reviewer' });
        await search.fill('Turner');
        const options = page.getByRole('option');
        await expect(options).toHaveText(['Alice Turner', 'Bob Turner']);
        if (input === 'keyboard') {
            await search.press('ArrowDown');
            await expect(search).toHaveAttribute('aria-activedescendant', (await options.first().getAttribute('id'))!);
            await search.press('Enter');
        } else {
            await options.first().click();
        }
        await expect(dialog.getByRole('status', { name: 'Assigned login' })).toHaveText('alice');
        await expect(search).toHaveValue('Alice Turner');
        await expect(search).toBeFocused();
        await expect(search).toHaveAttribute('aria-expanded', 'false');
    });
}
