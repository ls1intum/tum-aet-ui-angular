import { expect, test } from '@playwright/test';
import type { Locator } from '@playwright/test';

test('applies the compact viewport to responsive table columns', async ({ page }) => {
    await page.goto('./?path=/story/data-display-table--compact-viewport');

    const preview = page.locator('#storybook-preview-iframe');
    const canvas = page.frameLocator('#storybook-preview-iframe');
    await expect(preview).toBeAttached();
    await expect(canvas.getByRole('columnheader', { name: 'Participant' })).toBeVisible();
    await expect(preview).toHaveCSS('width', '360px');
    await expect(canvas.getByRole('columnheader', { name: 'Status' })).toBeHidden();
});

test('contains wide tables without creating page-level horizontal scrolling', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });

    await page.goto('./iframe.html?id=data-display-table--row-actions&viewMode=story');
    await expect(page.getByRole('table')).toBeVisible();
    const tableWrapper = page.getByRole('table').locator('..');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
    expect(await tableWrapper.evaluate((element) => element.scrollWidth)).toBeGreaterThan(await tableWrapper.evaluate((element) => element.clientWidth));

    await page.goto('./iframe.html?id=data-display-virtual-scroll-table--default&viewMode=story');
    const virtualTable = page.getByRole('table');
    await expect(virtualTable).toBeVisible();
    const participantHeader = page.getByRole('columnheader', { name: 'Participant' });
    const participantCell = page.getByRole('cell', { name: 'Participant 1', exact: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
    expect(await virtualTable.evaluate((element) => element.parentElement!.scrollWidth)).toBeGreaterThan(
        await virtualTable.evaluate((element) => element.parentElement!.clientWidth),
    );
    await virtualTable.evaluate((element) => {
        element.parentElement!.scrollLeft = 100;
    });
    await expect.poll(async () => (await participantHeader.boundingBox())?.x).toBe((await participantCell.boundingBox())?.x);

    const viewport = virtualTable.getByRole('rowgroup');
    await viewport.focus();
    await page.keyboard.press('End');
    await expect(virtualTable.getByRole('cell', { name: 'Participant 1000', exact: true })).toBeInViewport();
    await expect(viewport).toBeFocused();
    await page.keyboard.press('Home');
    await expect(participantCell).toBeInViewport();
});

test('keeps tab navigation inside a compact viewport and reveals the focused tab', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 640 });
    await page.goto('./iframe.html?id=navigation-tabs--default&viewMode=story');

    const tabList = page.getByRole('tablist');
    const settings = page.getByRole('tab', { name: 'Settings' });
    await expect(tabList).toHaveCSS('overflow-x', 'auto');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => document.documentElement.clientWidth));
    expect(await tabList.evaluate((element) => element.scrollWidth)).toBeGreaterThan(await tabList.evaluate((element) => element.clientWidth));

    await page.getByRole('tab', { name: 'Overview' }).focus();
    const initialScrollPosition = await tabList.evaluate((element) => element.scrollLeft);
    await page.keyboard.press('End');
    await expect(settings).toBeFocused();
    await expect(settings).toBeInViewport();
    await expect.poll(async () => tabList.evaluate((element) => element.scrollLeft)).toBeGreaterThan(initialScrollPosition);
});

test('aligns select-like overlays to their trigger', async ({ page }) => {
    for (const story of [
        { id: 'forms-autocomplete--default', name: 'Assignee', origin: '.tumaet-ui-autocomplete-container', panel: "[data-slot='combobox-content']" },
        { id: 'forms-select--default', name: 'Course language', origin: "[data-slot='select-trigger']", panel: "[data-slot='select-content']" },
    ]) {
        await page.setViewportSize({ width: 900, height: 700 });
        await page.goto(`./iframe.html?id=${story.id}&viewMode=story`);
        const trigger = page.getByRole('combobox', { name: story.name });
        await trigger.click();
        const origin = page.locator(story.origin);
        const panel = page.locator(story.panel);
        await expect(panel).toBeVisible();
        await expect.poll(async () => (await panel.boundingBox())?.width).toBe((await origin.boundingBox())?.width);

        await page.setViewportSize({ width: 280, height: 700 });
        await expect.poll(async () => (await panel.boundingBox())?.width).toBe((await origin.boundingBox())?.width);
    }
});

test('dismisses the list when the user clicks outside the control', async ({ page }) => {
    await page.setViewportSize({ width: 900, height: 700 });
    await page.goto('./iframe.html?id=forms-select--default&viewMode=story');

    const trigger = page.getByRole('combobox', { name: 'Course language' });
    const panel = page.locator("[data-slot='select-content']");
    await trigger.click();
    await expect(panel).toBeVisible();
    await page.mouse.click(4, 4);
    await expect(panel).toBeHidden();
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('keeps select text and controls separate at compact widths in both directions', async ({ page }) => {
    await page.setViewportSize({ width: 280, height: 640 });
    await page.goto('./iframe.html?id=forms-select--selected&viewMode=story');

    const root = page.locator('tumaet-ui-select');
    const trigger = root.getByRole('combobox', { name: 'Course language' });
    const label = trigger.locator("[data-slot='select-value']");
    const clear = root.getByRole('button', { name: 'Clear selection' });
    const indicator = trigger.locator('tumaet-ui-icon').last();

    const overlap = async (first: Locator, second: Locator) => {
        const firstBox = (await first.boundingBox())!;
        const secondBox = (await second.boundingBox())!;
        return Math.max(0, Math.min(firstBox.x + firstBox.width, secondBox.x + secondBox.width) - Math.max(firstBox.x, secondBox.x));
    };

    await expect(clear).toBeVisible();
    expect(await overlap(label, clear)).toBe(0);
    expect(await overlap(clear, indicator)).toBe(0);

    await page.locator('html').evaluate((element) => element.setAttribute('dir', 'rtl'));
    expect(await overlap(label, clear)).toBe(0);
    expect(await overlap(clear, indicator)).toBe(0);
});

test('keeps selected dates visually selected on hover', async ({ page }) => {
    await page.goto('./iframe.html?id=forms-date-picker--default&viewMode=story');
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const selectedDay = page.getByRole('gridcell', { selected: true });
    const selectedBackground = await selectedDay.evaluate((element) => getComputedStyle(element).backgroundColor);

    await selectedDay.hover();
    await expect(selectedDay).toHaveCSS('background-color', selectedBackground);
});

test('keeps focus visible when Tab wraps in a short calendar popover', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('./iframe.html?id=forms-date-picker--default&viewMode=story');
    await page.getByRole('button', { name: 'Open calendar' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('gridcell', { selected: true })).toBeFocused();
    for (const control of [
        dialog.getByRole('textbox', { name: 'Hour' }),
        dialog.getByRole('textbox', { name: 'Minute' }),
        dialog.getByRole('button', { name: 'Now' }),
        dialog.getByRole('button', { name: 'Done' }),
        dialog.getByRole('button', { name: /Previous month/ }),
    ]) {
        await page.keyboard.press('Tab');
        await expect(control).toBeFocused();
        await expect(control).toBeInViewport({ ratio: 1 });
    }
});

test.describe('Date Picker on a small touch screen', () => {
    test.use({ hasTouch: true, viewport: { width: 320, height: 640 } });

    test('keeps time editing and Done reachable together', async ({ page }) => {
        await page.goto('./iframe.html?id=forms-date-picker--default&viewMode=story');
        await page.getByRole('button', { name: 'Open calendar' }).click();
        const dialog = page.getByRole('dialog');
        const time = dialog.getByRole('group', { name: 'Time' });
        const hour = dialog.getByRole('textbox', { name: 'Hour' });
        const minute = dialog.getByRole('textbox', { name: 'Minute' });
        const done = dialog.getByRole('button', { name: 'Done' });
        await expect(dialog).toHaveAttribute('data-presentation', 'sheet');
        await expect(time).toBeInViewport({ ratio: 1 });
        await expect(done).toBeInViewport({ ratio: 1 });
        expect(await dialog.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
        await hour.fill('12');
        await minute.fill('34');
        await done.click();
        await expect(dialog).toBeHidden();
        await expect(page.getByRole('combobox', { name: 'Deadline' })).toHaveValue('13.06.2026 12:34');
    });
});

test('renders the initial radio selection in AutoDocs', async ({ page }) => {
    await page.goto('./iframe.html?id=forms-radio-button--docs&viewMode=docs');
    const checked = page.getByRole('radio', { name: 'Weekly' }).first();
    const box = checked.locator('xpath=following-sibling::*[1]');
    const uncheckedBox = page.getByRole('radio', { name: 'Daily' }).first().locator('xpath=following-sibling::*[1]');
    const marker = box.locator('.tumaet-ui-radio-button-icon');

    await expect(checked).toBeChecked();
    expect(await box.evaluate((element) => getComputedStyle(element).backgroundColor)).not.toBe(
        await uncheckedBox.evaluate((element) => getComputedStyle(element).backgroundColor),
    );
    await expect(marker).toHaveCSS('visibility', 'visible');
});

test('preserves component transitions in AutoDocs', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.goto('./iframe.html?id=forms-toggle-switch--docs&viewMode=docs');
    const toggle = page.getByRole('switch').first();
    const handle = page.locator('.tumaet-ui-toggle-switch-handle').first();

    await expect(handle).toHaveCSS('transition-duration', '0s');
    await toggle.focus();
    await expect(handle).toHaveCSS('transition-property', /inset-inline-start/);
    const duration = await handle.evaluate((element) => getComputedStyle(element).transitionDuration);
    expect(Number.parseFloat(duration)).toBeGreaterThan(0);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(handle).toHaveCSS('transition-duration', '0s');
    await toggle.click();
    await expect(toggle).toBeChecked();
});

test('keeps input-group seams logical in both text directions', async ({ page }) => {
    await page.goto('./iframe.html?id=forms-input-group--default&viewMode=story');
    const group = page.locator('tumaet-ui-input-group');
    const addons = page.locator('tumaet-ui-input-group-addon');
    const input = page.getByRole('textbox', { name: 'Budget' });

    const radii = async () =>
        group.evaluate((element) =>
            Array.from(element.children).map((child) => {
                const style = getComputedStyle(child);
                return [style.borderTopLeftRadius, style.borderTopRightRadius];
            }),
        );
    const tokenColor = (token: string) =>
        group.evaluate((element, name) => {
            const probe = document.createElement('span');
            probe.style.color = `var(${name})`;
            element.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
        }, token);

    const ltrRadii = await radii();
    expect(ltrRadii[0][0]).not.toBe('0px');
    expect(ltrRadii[0][1]).toBe('0px');
    expect(ltrRadii[1]).toEqual(['0px', '0px']);
    expect(ltrRadii[2][0]).toBe('0px');
    expect(ltrRadii[2][1]).toBe(ltrRadii[0][0]);

    await input.hover();
    const hoverColor = await tokenColor('--tumaet-ui-control-border-hover-color');
    await expect(input).toHaveCSS('border-color', hoverColor);
    await expect(addons.first()).toHaveCSS('border-color', hoverColor);
    await input.focus();
    const focusColor = await tokenColor('--tumaet-ui-focus-color');
    await expect(input).toHaveCSS('border-color', focusColor);
    await expect(addons.first()).toHaveCSS('border-color', focusColor);

    await page.locator('html').evaluate((element) => element.setAttribute('dir', 'rtl'));
    await expect(addons.first()).toBeVisible();
    await expect(input).toBeVisible();
    expect(await radii()).toEqual([[ltrRadii[0][1], ltrRadii[0][0]], ltrRadii[1], [ltrRadii[2][1], ltrRadii[2][0]]]);

    await page.goto('./iframe.html?id=forms-input-number--in-input-group&viewMode=story');
    const numberGroup = page.locator('tumaet-ui-input-group');
    const numberInput = page.getByRole('spinbutton', { name: 'Capacity' });
    const increment = page.locator('.tumaet-ui-input-number-increment');
    const decrement = page.locator('.tumaet-ui-input-number-decrement');
    const numberRadii = async () => numberInput.evaluate((element) => [getComputedStyle(element).borderTopLeftRadius, getComputedStyle(element).borderTopRightRadius]);
    const ltrNumberRadii = await numberRadii();
    expect(ltrNumberRadii[0]).toBe('0px');
    expect(ltrNumberRadii[1]).toBe('0px');
    expect(await numberGroup.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
    await numberInput.focus();
    await increment.click();
    await expect(numberInput).toBeFocused();
    await expect(numberInput).toHaveValue('1');
    await decrement.click();
    await expect(numberInput).toBeFocused();
    await expect(numberInput).toHaveValue('0');
    await page.locator('html').evaluate((element) => element.setAttribute('dir', 'rtl'));
    await expect(numberGroup).toBeVisible();
    expect(await numberRadii()).toEqual([ltrNumberRadii[1], ltrNumberRadii[0]]);

    await page.goto('./iframe.html?id=forms-select-button--default&viewMode=story');
    await page.locator('html').evaluate((element) => element.setAttribute('dir', 'rtl'));
    const day = page.getByRole('radio', { name: 'Day', exact: true });
    const indicator = page.locator('[data-slot="segmented-control-indicator"]');
    await day.click();
    await expect(day).toBeChecked();
    await expect(indicator).toBeVisible();
    const box = (await day.boundingBox())!;
    await expect.poll(async () => (await indicator.boundingBox())?.x).toBeCloseTo(box.x, 0);
    await expect.poll(async () => (await indicator.boundingBox())?.width).toBeCloseTo(box.width, 0);
});

test('keeps button component and directive sizes aligned', async ({ page }) => {
    for (const size of ['small', 'default', 'large']) {
        await page.goto(`./iframe.html?id=actions-button--default&viewMode=story&args=size:${size}`);
        const componentHeight = (await page.getByRole('button', { name: 'Continue' }).boundingBox())!.height;

        await page.goto(`./iframe.html?id=actions-button-directive--default&viewMode=story&args=size:${size}`);
        const directiveHeight = (await page.getByRole('button', { name: 'Native button' }).boundingBox())!.height;

        expect(componentHeight).toBe(directiveHeight);
    }
});

test('uses the same theme typography for Select and its SDK parts inside a custom layout', async ({ page }) => {
    async function typography(id: string, name: string) {
        await page.goto(`./iframe.html?id=forms-select--${id}&viewMode=story`);
        const trigger = page.getByRole('combobox', { name });
        await expect(trigger).toBeVisible();
        return trigger.evaluate((button) => {
            const parent = button.closest<HTMLElement>('#storybook-root')!;
            parent.style.font = '22px/2 serif';
            parent.style.setProperty('--tumaet-ui-font-family', 'monospace');
            const { fontFamily, fontSize, lineHeight } = getComputedStyle(button);
            return { fontFamily, fontSize, lineHeight };
        });
    }
    const component = await typography('default', 'Course language');
    expect(component.fontFamily).toBe('monospace');
    expect(await typography('native-parts', 'Submission access')).toEqual(component);
});

test('keeps the dialog close target intact when its accessible name comes from another element', async ({ page }) => {
    await page.goto('./iframe.html?id=overlays-dialog--default&viewMode=story');
    await page.getByRole('button', { name: 'Open confirmation' }).click();
    const close = page.getByRole('button', { name: 'Close', exact: true });
    await expect(close).toBeVisible();
    const size = () => close.evaluate((button) => [button.clientWidth, button.clientHeight]);
    const original = await size();
    await close.evaluate((button) => {
        const label = document.createElement('span');
        label.hidden = true;
        label.id = 'close-label';
        label.textContent = 'Close';
        button.after(label);
        button.setAttribute('aria-labelledby', label.id);
        button.removeAttribute('aria-label');
    });
    expect(await size()).toEqual(original);
    await close.click();
    await expect(page.getByRole('dialog')).toBeHidden();
});
