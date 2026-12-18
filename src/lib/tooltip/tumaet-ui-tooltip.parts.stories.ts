import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button';
import { TumAetUiTooltipParts } from './index';

/**
 * Explain a control on hover or keyboard focus. Import `TumAetUiTooltipParts` for the
 * [SDK tooltip parts](https://ui-sdk.dev/docs/angular/components/tooltip) and use a `data-tumaet` ancestor for styling.
 * A text button keeps its name and gains a description even before the hint opens.
 * The theme positions the tip using the SDK’s anchor offset. Use a popover for interactive content.
 */
@Component({
    selector: 'tumaet-ui-tooltip-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TumAetUiTooltipParts, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: `
        <ng-container uiTooltip [defaultOpen]="defaultOpen()" [delay]="delay()" [closeDelay]="closeDelay()">
            <button type="button" tumAetUiButton uiTooltipTrigger>Export</button>
            <div *uiTooltipContent="{ side: side(), sideOffset: 10 }">
                {{ hint() }}
            </div>
        </ng-container>
    `,
})
class TooltipDemoComponent {
    /** Start with the tooltip visible. */
    readonly defaultOpen = input(false);
    /** A short plain-text description of the action. */
    readonly hint = input('Downloads the current result as a CSV file');
    /** Preferred edge of the trigger. Start and end follow the reading direction. */
    readonly side = input<'top' | 'bottom' | 'start' | 'end'>('top');
    /** Milliseconds to wait before opening on hover. */
    readonly delay = input(150);
    /** Milliseconds to wait after leaving both the trigger and the hint. */
    readonly closeDelay = input(100);
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Overlays/Tooltip',
    component: TooltipDemoComponent,
    parameters: { docs: { source: { code: '' } } },
    args: { side: 'top', delay: 150, closeDelay: 100, hint: 'Downloads the current result as a CSV file' },
    argTypes: {
        defaultOpen: { control: false },
        hint: { control: 'text' },
        side: { control: 'inline-radio', options: ['top', 'bottom', 'start', 'end'] },
        delay: { control: { type: 'number', min: 0, step: 50 } },
        closeDelay: { control: { type: 'number', min: 0, step: 50 } },
    },
});

/** Hover over Export or focus it with Tab to learn the file format. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiTooltipParts } from '@tumaet/ui-angular/tooltip';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTooltipParts, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: \`
        <ng-container uiTooltip [delay]="150" [closeDelay]="100">
            <button type="button" tumAetUiButton uiTooltipTrigger>Export</button>
            <div *uiTooltipContent="{ sideOffset: 10 }">
                Downloads the current result as a CSV file
            </div>
        </ng-container>
    \`,
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Inspect the open hint. Press Escape to dismiss it or focus Export to show it again. */
export const Open = meta.story({
    args: { defaultOpen: true },
    tags: ['!autodocs'],
});

Open.test('exposes the hint as a tooltip', { tags: ['!dev', '!manifest'] }, async ({ args, canvas }) => {
    await waitFor(() => expect(canvas.getByRole('tooltip', { name: args.hint })).toBeVisible());
});

Default.test('shows the description on focus', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Export' });
    await userEvent.tab();
    const tooltip = await canvas.findByRole('tooltip', { name: args.hint });
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
    await expect(trigger).toHaveAccessibleDescription(args.hint);
});

Default.test('dismisses the hint with Escape', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Export' });
    await userEvent.tab();
    await canvas.findByRole('tooltip', { name: args.hint });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull());
    await expect(trigger).toHaveFocus();
    await expect(trigger).toHaveAccessibleDescription(args.hint);
});

Default.test('stays visible while the pointer moves onto the hint', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Export' });
    await userEvent.hover(trigger);
    const tooltip = await canvas.findByRole('tooltip', { name: args.hint });
    await waitFor(async () => {
        const tip = getComputedStyle(tooltip, '::before');
        const bubble = tooltip.getBoundingClientRect();
        const anchor = trigger.getBoundingClientRect();
        await expect(tip.content).not.toBe('none');
        await expect(tip[tooltip.dataset['side'] === 'top' ? 'bottom' : 'top']).toBe('0px');
        await expect(Math.abs(bubble.left + parseFloat(tip.left) - (anchor.left + anchor.width / 2))).toBeLessThan(1);
    });
    await userEvent.hover(tooltip);
    await waitFor(() => expect(tooltip).toBeVisible());
    // Move clear of both the hint and the pointer path back to its trigger.
    await userEvent.pointer({ target: tooltip.ownerDocument.body, coords: { clientX: window.innerWidth - 1, clientY: window.innerHeight - 1 } });
    await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull());
});
