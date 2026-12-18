import { readFileSync } from 'node:fs';
import { type Page, expect, test } from '@playwright/test';
import { themes } from 'storybook/theming';

test.use({ colorScheme: 'light' });

test('the welcome examples work independently and keep the selected theme on navigation', async ({ page }) => {
    await page.goto('./?path=/docs/introduction--docs&globals=theme:dark');
    const docs = page.frameLocator('#storybook-preview-iframe');
    const week = docs.getByRole('radio', { name: 'Week', exact: true });
    await week.click();
    await expect(week).toHaveAttribute('aria-checked', 'true');
    const trigger = docs.getByRole('button', { name: 'Open confirmation' });
    await trigger.click();
    await expect(docs.getByRole('dialog', { name: 'Confirm enrollment' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(week).toHaveAttribute('aria-checked', 'true');
    const link = docs.getByRole('link', { name: 'Find an exercise' });
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/path=\/docs\/patterns-find-an-exercise--docs/);
    await expect(docs.getByRole('heading', { level: 1, name: 'Find an exercise' })).toBeVisible();
    await expect(docs.locator('html')).toHaveAttribute('data-theme', 'dark');
    const example = docs.getByRole('region', { name: 'Course exercises' });
    await expect(example.getByRole('searchbox', { name: 'Search exercises' })).toHaveValue('');
    await expect(example.getByRole('listitem')).toHaveCount(3);
    await expect(example.getByRole('status')).toHaveText('3 of 3 exercises');
});

test('the welcome examples fit a narrow screen and lead to the matching Angular recipe', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./?path=/docs/introduction--docs');
    const docs = page.frameLocator('#storybook-preview-iframe');
    const notifications = docs.getByRole('switch', { name: 'Email notifications' });
    await notifications.focus();
    await page.keyboard.press('Space');
    await expect(notifications).toBeChecked();
    await expect(docs.getByRole('radio', { name: 'Month', exact: true })).toBeVisible();
    await expect(docs.getByRole('button', { name: 'Open confirmation' })).toBeVisible();
    expect(await docs.locator('html').evaluate((root) => root.scrollWidth - root.clientWidth)).toBeLessThanOrEqual(1);
    await docs.getByRole('link', { name: 'Toggle Switch', exact: true }).click();
    await expect(page).toHaveURL(/path=\/docs\/forms-toggle-switch--docs/);
    await expect(docs.getByRole('switch', { name: 'Show code' }).first()).toBeVisible();
});

test('direct Docs links use the requested theme for prose and live controls', async ({ page }) => {
    await page.goto('./iframe.html?id=foundations--color-and-type&viewMode=docs&globals=theme:dark');
    await expect(page.getByRole('heading', { level: 1, name: 'Color and type' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'primary solid', exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    const background = await page.evaluate((color) => {
        const sample = document.createElement('span');
        sample.style.backgroundColor = color;
        document.body.append(sample);
        const result = getComputedStyle(sample).backgroundColor;
        sample.remove();
        return result;
    }, themes.dark.appContentBg);
    await expect(page.locator('.sbdocs-wrapper')).toHaveCSS('background-color', background);
});

test('each Checkbox label acts on its own example in the assembled Docs page', async ({ page }) => {
    await page.goto('./iframe.html?id=forms-checkbox--docs&viewMode=docs');
    const name = 'Accept the terms and conditions';
    const labels = page.locator('label').filter({ has: page.getByRole('checkbox'), hasText: name });
    const first = labels.first().getByRole('checkbox');
    const second = labels.nth(1).getByRole('checkbox');
    await expect(first).toHaveAccessibleName(name);
    await expect(second).toHaveAccessibleName(name);
    await expect(first).not.toBeChecked();
    await expect(second).toBeEnabled();
    await expect(second).toBeChecked();
    await labels.nth(1).click();
    await expect(second).not.toBeChecked();
    await expect(first).not.toBeChecked();
});

// Compare the rendered reference with Angular's binding names, independently
// of the story controls. A playground argument can look just like an input.
async function checkBindings(page: Page, id: string) {
    const response = await page.request.get(`./services/core/docgen/${id}.json`);
    await expect(response).toBeOK();
    const { angularComponentMeta, subcomponents } = (await response.json()).components[id];
    const { inputs, outputs, name } = angularComponentMeta;
    const bindings = page.getByRole('region', { name: 'Angular bindings' });
    if (inputs.length || outputs.length) {
        const table = bindings.getByRole('table').first();
        await expect(bindings.getByRole('heading', { name, level: 3 })).toBeVisible();
        const names = table.locator('tbody tr > td:first-child:not([colspan])');
        await expect.poll(async () => (await names.allTextContents()).map((value) => value.replace(/\*$/, '')).sort()).toEqual([...inputs, ...outputs].sort());
    } else if (subcomponents) {
        await expect(bindings.getByRole('table').first()).toBeVisible();
    }
}

test('Button Controls update the example independently of the API and variants', async ({ page }) => {
    await page.goto('./iframe.html?id=actions-button--docs&viewMode=docs');
    const label = page
        .getByRole('row')
        .filter({ has: page.getByRole('cell', { name: 'label', exact: true }) })
        .getByRole('textbox');
    await label.fill('Submit solution');
    await expect(page.getByRole('button', { name: 'Submit solution', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continue', exact: true }).first()).toBeVisible();
    await expect(page.getByRole('region', { name: 'Angular bindings' }).getByText('clicked', { exact: true })).toBeVisible();
});

test('Controls include renamed arguments and optional settings with no initial value', async ({ page }) => {
    await page.goto('./iframe.html?id=forms-toggle-switch--docs&viewMode=docs');
    await expect(page.getByRole('cell', { name: 'Initially on', exact: true })).toBeVisible();
    await expect(page.getByRole('cell', { name: 'label', exact: true })).toBeVisible();
    await page.goto('./iframe.html?id=forms-search-field--docs&viewMode=docs');
    await expect(
        page
            .getByRole('row')
            .filter({ has: page.getByRole('cell', { name: 'size', exact: true }) })
            .getByRole('radio')
            .first(),
    ).toBeVisible();
});

test('the composition guide keeps the draft intact while changing views and choosing a command', async ({ page }) => {
    await page.goto('./iframe.html?id=introduction--composition&viewMode=docs');
    const title = page.getByRole('textbox', { name: 'Course title' });
    await title.fill('Advanced algorithms');
    await page.getByRole('tab', { name: 'Exercises' }).click();
    await expect(title).toBeHidden();
    const actions = page.getByRole('button', { name: 'Course actions' });
    await actions.press('Enter');
    await page.getByRole('menuitem', { name: 'Add students' }).press('ArrowDown');
    await expect(page.getByRole('menuitem', { name: 'Add tutors' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Adding tutors', { exact: true })).toBeVisible();
    await page.getByRole('tab', { name: 'Overview' }).click();
    await expect(title).toHaveValue('Advanced algorithms');
});

// Exercise the same public asset and copy action a reader gets on every generated component page.
const { entries } = JSON.parse(readFileSync('build/storybook/index.json', 'utf8')) as {
    entries: Record<string, { type: string; id: string; importPath: string; tags: string[] }>;
};

test('opening an example never runs its interaction test', () => {
    const publicTests = Object.values(entries).filter(
        ({ tags }) => (tags.includes('play-fn') || tags.includes('test-fn')) && (tags.includes('dev') || tags.includes('autodocs') || tags.includes('manifest')),
    );
    expect(
        publicTests.map(({ id }) => id),
        "Attach interactions with Story.test() and tags ['!dev', '!manifest']",
    ).toEqual([]);
});

for (const [story, expanded] of [
    ['toggleable', true],
    ['collapsed', false],
] as const) {
    test(`Panel starts ${expanded ? 'expanded' : 'collapsed'} without toggling on load or refresh`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.addInitScript(() => {
            // Observe from the first paint. Checking only the final state misses a close/reopen cycle.
            window.addEventListener('transitionrun', (event) => {
                if (event.target instanceof Element && event.target.matches('[data-slot="collapsible-panel"]')) {
                    document.documentElement.dataset.panelTransition = event.propertyName;
                }
            });
        });
        await page.goto(`./?path=/story/data-display-panel--${story}`);
        const preview = page.frameLocator('#storybook-preview-iframe');
        const toggle = preview.getByRole('button', { name: 'Submission checklist' });
        const panel = preview.locator('[data-slot="collapsible-panel"]');
        for (const refresh of [false, true]) {
            if (refresh) await page.reload();
            await expect(toggle).toHaveAttribute('aria-expanded', String(expanded));
            await expect(panel).toBeVisible({ visible: expanded });
            await expect(panel).toHaveJSProperty('hidden', !expanded);
            await panel.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
            await expect(preview.locator('html')).not.toHaveAttribute('data-panel-transition');
            await expect(toggle).not.toBeFocused();
        }
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', String(!expanded));
        await expect(panel).toBeVisible({ visible: !expanded });
        await expect(panel).toHaveJSProperty('hidden', expanded);
        await expect(preview.locator('html')).toHaveAttribute('data-panel-transition', /^(height|block-size)$/);
    });
}

for (const entry of Object.values(entries)) {
    if (entry.type !== 'docs' || !entry.tags.includes('autodocs') || !entry.importPath.startsWith('./src/lib/')) continue;
    test(`${entry.id} documents its API and copies the packed consumer example`, async ({ page, context }) => {
        await context.grantPermissions(['clipboard-read', 'clipboard-write']);
        const id = entry.id.split('--')[0];
        const primary = Object.values(entries).find((story) => story.type === 'story' && story.importPath === entry.importPath);
        if (!primary) throw new Error(`No primary story in ${entry.importPath}`);
        const response = await page.request.get(`./services/core/story-docs/${id}.json`);
        await expect(response).toBeOK();
        const { components } = await response.json();
        const stories: Record<string, { snippet: string }> = components[id].stories;
        expect(stories[primary.id].snippet).toBeTruthy();
        const examples = Object.values(stories)
            .map(({ snippet }) => snippet)
            .filter(Boolean);
        await page.goto(`./iframe.html?id=${entry.id}&viewMode=docs`);
        if (primary.tags.includes('sdk-parts')) {
            await expect(page.locator('a[href^="https://ui-sdk.dev/docs/angular/components/"]').first()).toBeVisible();
            await expect(page.getByRole('region', { name: 'Angular bindings' })).toHaveCount(0);
        } else {
            await checkBindings(page, id);
        }
        const showCode = page.getByRole('switch', { name: 'Show code' });
        await expect(showCode).toHaveCount(examples.length);
        for (const [index, snippet] of examples.entries()) {
            await showCode.nth(index).click();
            const hideCode = page.getByRole('switch', { name: 'Hide code' });
            await expect(hideCode).toBeChecked();
            await page.getByRole('button', { name: 'Copy code' }).nth(index).click();
            await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(snippet);
            await hideCode.click();
            await expect(showCode).toHaveCount(examples.length);
        }
        await page.setViewportSize({ width: 360, height: 800 });
        await expect.poll(() => page.locator('html').evaluate((root) => root.scrollWidth - root.clientWidth)).toBeLessThanOrEqual(1);
    });
}
