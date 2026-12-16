import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, waitForElementToBeRemoved } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiTooltipDirective } from './tumaet-ui-tooltip.directive';

const meta = preview.type<{ args: { tumAetUiTooltip: string; tumAetUiTooltipPlacement: 'top' | 'right' | 'bottom' | 'left' } }>().meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Overlays/Tooltip',
    component: TumAetUiTooltipDirective,
    args: {
        tumAetUiTooltip: 'Downloads the current result as a CSV file',
        tumAetUiTooltipPlacement: 'top',
        showDelayMs: 150,
        hideDelayMs: 100,
    },
    argTypes: {
        tumAetUiTooltip: { control: 'text' },
        showDelayMs: { control: { type: 'number', min: 0, step: 50 } },
        hideDelayMs: { control: { type: 'number', min: 0, step: 50 } },
        tumAetUiTooltipPlacement: {
            control: 'inline-radio',
            options: ['top', 'right', 'bottom', 'left'],
        },
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonDirective],
        }),
    ],
    render: (args) => ({
        props: args,
        template: `<button type="button" tumAetUiButton ${argsToTemplate(args)}>Export</button>`,
    }),
});

/** Hover over Export or focus it with the keyboard to learn the file format. Escape dismisses the hint without moving focus. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiTooltipDirective } from '@tumaet/ui-angular/tooltip';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective, TumAetUiTooltipDirective],
    template: '<button type="button" tumAetUiButton tumAetUiTooltip="Downloads the current result as a CSV file">Export</button>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** While the hint is visible, `aria-describedby` links the Export button to the tooltip text. */
export const Open = meta.story({
    tags: ['!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Export' });
        await userEvent.tab();

        const tooltip = await screen.findByRole('tooltip', { name: 'Downloads the current result as a CSV file' });
        await expect(trigger).toHaveAttribute('aria-describedby', tooltip.id);
        await expect(trigger).toHaveAccessibleDescription('Downloads the current result as a CSV file');
    },
});

export const DismissesWithEscape = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Export' });
        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        const tooltip = await screen.findByRole('tooltip', { name: 'Downloads the current result as a CSV file' });
        const tooltipRemoved = waitForElementToBeRemoved(tooltip);
        await userEvent.keyboard('{Escape}');
        await tooltipRemoved;
        await expect(trigger).toHaveFocus();
        await expect(trigger).not.toHaveAttribute('aria-describedby');
    },
});

export const Hoverable = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Export' });
        await userEvent.hover(trigger);
        const tooltip = await screen.findByRole('tooltip', { name: 'Downloads the current result as a CSV file' });

        const bounds = tooltip.getBoundingClientRect();
        await userEvent.unhover(trigger);
        // The hint is transparent to pointer events, so the underlying document receives movement over its bounds.
        await userEvent.pointer({ target: tooltip.ownerDocument.body, coords: { clientX: bounds.left + bounds.width / 2, clientY: bounds.top + bounds.height / 2 } });
        await new Promise((resolve) => setTimeout(resolve, 150));
        await expect(tooltip).toBeVisible();

        const tooltipRemoved = waitForElementToBeRemoved(tooltip);
        await userEvent.keyboard('{Escape}');
        await tooltipRemoved;
    },
});
