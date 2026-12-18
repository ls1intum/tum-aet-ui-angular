import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button';
import { AetPopover } from './index';

/**
 * Keep a short task beside its trigger. Import `AetPopover` for the
 * [SDK popover parts](https://ui-sdk.dev/docs/angular/components/popover) and use a `data-tumaet` ancestor for styling.
 * The panel opens centered below the trigger and can flip or shift to stay on screen.
 * The title names the dialog and the description explains what the choice affects.
 * Set `modal` to keep focus inside until the user finishes or dismisses the task.
 */
@Component({
    selector: 'tumaet-ui-popover-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AetPopover, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: `
        <ng-container uiPopover [modal]="modal()" [openOnHover]="openOnHover()">
            <button type="button" tumAetUiButton uiPopoverTrigger>Mute notifications</button>
            <div *uiPopoverContent>
                <h2 uiPopoverTitle>Notification options</h2>
                <p uiPopoverDescription>Only notifications for this exercise will pause.</p>
                <button type="button" tumAetUiButton uiPopoverClose (click)="muted.set(true)">Mute for one hour</button>
                <button type="button" tumAetUiButton severity="secondary" uiPopoverClose>Cancel</button>
            </div>
        </ng-container>
        @if (muted()) {
            <p role="status">Notifications muted for one hour</p>
        }
    `,
})
class PopoverDemoComponent {
    /** Trap focus and keep the rest of the page inert while open. */
    readonly modal = input(true);
    /** Let pointer users preview the options without clicking. */
    readonly openOnHover = input(false);
    protected readonly muted = signal(false);
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Overlays/Popover',
    component: PopoverDemoComponent,
    parameters: { docs: { source: { code: '' } } },
    args: { modal: true, openOnHover: false },
    argTypes: { modal: { control: 'boolean' }, openOnHover: { control: 'boolean' } },
});

/** Choose a duration to pause notifications or cancel without changing the setting. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { AetPopover } from '@tumaet/ui-angular/popover';

@Component({
    selector: 'app-example',
    imports: [AetPopover, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: \`
        <ng-container uiPopover [modal]="true">
            <button type="button" tumAetUiButton uiPopoverTrigger>Mute notifications</button>
            <div *uiPopoverContent>
                <h2 uiPopoverTitle>Notification options</h2>
                <p uiPopoverDescription>Only notifications for this exercise will pause.</p>
                <button type="button" tumAetUiButton uiPopoverClose (click)="muted.set(true)">Mute for one hour</button>
                <button type="button" tumAetUiButton severity="secondary" uiPopoverClose>Cancel</button>
            </div>
        </ng-container>
        @if (muted()) {
            <p role="status">Notifications muted for one hour</p>
        }
    \`,
})
export class ExampleComponent {
    readonly muted = signal(false);
}`,
            },
        },
    },
});

/** Remove padding on the content itself so the summary divider reaches both edges. */
export const NoPadding = meta.story({
    decorators: [moduleMetadata({ imports: [...AetPopover, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `
            <ng-container uiPopover>
                <button type="button" tumAetUiButton uiPopoverTrigger>Show submission summary</button>
                <div *uiPopoverContent style="padding: 0; gap: 0">
                    <h2 uiPopoverTitle style="padding: 1rem">12 submissions</h2>
                    <p uiPopoverDescription style="padding: 1rem; border-block-start: 1px solid var(--tumaet-ui-border-color)">4 awaiting review</p>
                </div>
            </ng-container>
        `,
    }),
});

export const OpensAndTrapsFocus = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Mute notifications' });
        await userEvent.click(trigger);
        const dialog = await canvas.findByRole('dialog', { name: 'Notification options' });
        await expect(dialog).toHaveAccessibleDescription('Only notifications for this exercise will pause.');
        await expect(dialog).toHaveAttribute('aria-modal', 'true');
        const confirm = within(dialog).getByRole('button', { name: 'Mute for one hour' });
        await waitFor(() => expect(confirm).toHaveFocus());
        await userEvent.tab();
        await expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus();
        await userEvent.tab();
        await waitFor(() => expect(confirm).toHaveFocus());
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Notifications muted for one hour'));
        await waitFor(() => expect(trigger).toHaveFocus());
    },
});

export const ClosesOnEscape = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Mute notifications' });
        await userEvent.click(trigger);
        await canvas.findByRole('dialog', { name: 'Notification options' });
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
        await expect(canvas.queryByRole('status')).toBeNull();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(trigger).toHaveFocus());
    },
});

/** Hover to preview the options without moving focus. A press still opens the popover for keyboard and touch users. */
export const OpensOnHover = meta.story({
    args: { modal: false, openOnHover: true },
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Mute notifications' });
        await userEvent.hover(trigger);
        const panel = await canvas.findByRole('dialog', { name: 'Notification options' });
        await expect(panel).not.toHaveAttribute('aria-modal', 'true');
        const option = within(panel).getByRole('button', { name: 'Mute for one hour' });
        await userEvent.hover(option);
        await waitFor(() => expect(option).toBeVisible());
        await expect(option).not.toHaveFocus();
        await expect(trigger).not.toHaveFocus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
        await waitFor(() => expect(canvas.queryByRole('dialog')).toBeNull());
    },
});
