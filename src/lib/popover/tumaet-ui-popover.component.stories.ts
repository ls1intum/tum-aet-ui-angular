import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, screen, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import type { TumAetUiOverlayAlignment, TumAetUiOverlayPlacement } from '../overlay/tumaet-ui-overlay.service';
import { TumAetUiPopoverTriggerDirective } from './tumaet-ui-popover-trigger.directive';
import { TumAetUiPopoverComponent, type TumAetUiPopoverOpenOn, type TumAetUiPopoverPaddingOption } from './tumaet-ui-popover.component';

const meta = preview.type<{ args: { triggerLabel: string } }>().meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Overlays/Popover',
    component: TumAetUiPopoverComponent,
    subcomponents: { PopoverTrigger: TumAetUiPopoverTriggerDirective },
    args: {
        alignment: 'center',
        ariaLabel: 'Exercise actions',
        openOn: 'click',
        padding: 'default',
        openChange: fn(),
        placement: 'bottom',
        triggerLabel: 'More actions',
    },
    argTypes: {
        openChange: { control: false },
        triggerLabel: { control: 'text', description: 'Visible text on the button that opens the popover.' },
        alignment: {
            control: 'inline-radio',
            options: ['center', 'start', 'end'] satisfies TumAetUiOverlayAlignment[],
        },
        openOn: {
            control: 'inline-radio',
            options: ['click', 'hover'] satisfies TumAetUiPopoverOpenOn[],
        },
        padding: {
            control: 'inline-radio',
            options: ['default', 'none'] satisfies TumAetUiPopoverPaddingOption[],
        },
        placement: {
            control: 'inline-radio',
            options: ['top', 'bottom', 'left', 'right'] satisfies TumAetUiOverlayPlacement[],
        },
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonDirective, TumAetUiPopoverTriggerDirective],
        }),
    ],
    // A template rather than a bare component: the contract needs both content projection and the trigger
    // directive on a separate host, neither of which Storybook can express through args alone.
    render: (args) => ({
        props: args,
        template: `
            <button tumAetUiButton [tumAetUiPopoverTrigger]="menu">{{ triggerLabel }}</button>
            <tumaet-ui-popover #menu ${argsToTemplate(args, { exclude: ['triggerLabel'] })}>
                <div class="tumaet:flex tumaet:flex-col tumaet:gap-2">
                    <button tumAetUiButton severity="secondary" variant="outlined">Edit</button>
                    <button tumAetUiButton severity="secondary" variant="outlined">Duplicate</button>
                    <button tumAetUiButton severity="danger" variant="outlined">Delete</button>
                </div>
            </tumaet-ui-popover>
        `,
    }),
});

/** Connect the button to the popover with `tumAetUiPopoverTrigger`. Focus stays inside the open panel until dismissal. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiPopoverComponent, TumAetUiPopoverTriggerDirective } from '@tumaet/ui-angular/popover';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective, TumAetUiPopoverComponent, TumAetUiPopoverTriggerDirective],
    template:
        '<button type="button" tumAetUiButton [tumAetUiPopoverTrigger]="actions">More actions</button>' +
        '<tumaet-ui-popover #actions ariaLabel="Exercise actions">' +
        '  <div style="display: grid; gap: 0.5rem;">' +
        '    <button type="button" tumAetUiButton severity="secondary" variant="outlined">Edit</button>' +
        '    <button type="button" tumAetUiButton severity="secondary" variant="outlined">Duplicate</button>' +
        '    <button type="button" tumAetUiButton severity="danger" variant="outlined">Delete</button>' +
        '  </div>' +
        '</tumaet-ui-popover>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Set `padding="none"` so the divider reaches both edges. Each section can still have its own spacing. */
export const NoPadding = meta.story({
    args: {
        ariaLabel: 'Submission summary',
        padding: 'none',
        triggerLabel: 'Show submission summary',
    },
    render: (args) => ({
        props: args,
        template: `
            <button tumAetUiButton [tumAetUiPopoverTrigger]="menu">{{ triggerLabel }}</button>
            <tumaet-ui-popover #menu ${argsToTemplate(args, { exclude: ['triggerLabel'] })}>
                <div class="tumaet:w-72">
                    <div class="tumaet:flex tumaet:items-center tumaet:justify-center tumaet:py-6">12 submissions</div>
                    <div class="tumaet:border-t tumaet:border-border"></div>
                    <div class="tumaet:flex tumaet:items-center tumaet:justify-center tumaet:py-6">4 awaiting review</div>
                </div>
            </tumaet-ui-popover>
        `,
    }),
});

export const OpensAndTrapsFocus = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'More actions' });
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(trigger);

        const panel = await screen.findByRole('dialog', { name: 'Exercise actions' });
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect(panel).toHaveAttribute('aria-modal', 'true');
        await waitFor(() => expect(panel.contains(panel.ownerDocument.activeElement)).toBe(true));
        await userEvent.tab();
        await expect(panel.contains(panel.ownerDocument.activeElement)).toBe(true);
        // Waited for: the panel grows into place from transparent, so it is not yet visible on the frame it opens.
        await waitFor(() => expect(within(panel).getByRole('button', { name: 'Delete' })).toBeVisible());
        await expect(args.openChange).toHaveBeenCalledWith(true);
    },
});

export const ClosesOnEscape = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'More actions' });
        await userEvent.click(trigger);

        const panel = await screen.findByRole('dialog', { name: 'Exercise actions' });
        const panelRemoved = waitForElementToBeRemoved(panel);
        await userEvent.keyboard('{Escape}');
        await panelRemoved;

        await expect(args.openChange).toHaveBeenLastCalledWith(false);
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(trigger).toHaveFocus());
    },
});

/** Use `openOn="hover"` when the button has its own click action. Hover or focus reveals the extra option, and Tab moves into the panel. */
export const OpensOnHover = meta.story({
    args: {
        ariaLabel: 'Notification options',
        openOn: 'hover',
        triggerLabel: 'Mute notifications',
    },
    render: (args) => ({
        props: args,
        template: `
            <button tumAetUiButton [tumAetUiPopoverTrigger]="options">{{ triggerLabel }}</button>
            <tumaet-ui-popover #options ${argsToTemplate(args, { exclude: ['triggerLabel'] })}>
                <button tumAetUiButton severity="secondary" variant="outlined">Mute for one hour</button>
            </tumaet-ui-popover>
        `,
    }),
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Mute notifications' });

        await userEvent.hover(trigger);
        const panel = await screen.findByRole('dialog', { name: 'Notification options' });
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect(args.openChange).toHaveBeenCalledWith(true);

        await expect(panel).not.toHaveAttribute('aria-modal');
        // The pointer may cross onto the panel without the popover closing.
        const option = within(panel).getByRole('button', { name: 'Mute for one hour' });
        await userEvent.hover(option);
        await waitFor(() => expect(option).toBeVisible());

        const panelRemoved = waitForElementToBeRemoved(panel);
        await userEvent.keyboard('{Escape}');
        await panelRemoved;
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
});
