import { expect, fn } from 'storybook/test';
import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import preview from '../../../.storybook/preview';

import { TumAetUiMessageComponent, TumAetUiMessageSeverity } from './tumaet-ui-message.component';

const severities: TumAetUiMessageSeverity[] = ['info', 'success', 'warn', 'error', 'secondary', 'contrast'];

const meta = preview.meta({
    title: 'Feedback/Message',
    component: TumAetUiMessageComponent,
    args: {
        text: 'The exercise opens tomorrow.',
        severity: 'info',
        dismissed: fn(),
        dismissible: false,
    },
    argTypes: {
        dismissed: { control: false },
        dismissButtonAriaLabel: { if: { arg: 'dismissible' }, control: 'text' },
        icon: {
            control: false,
        },
        severity: {
            control: 'select',
            options: severities,
        },
    },
    parameters: { docs: { source: { code: '' } } },
});

/** Use `info` for a routine update such as an opening date. Supply `icon` separately if you want a visual cue. */
export const Default = meta.story({
    render: (args) => ({ props: { ...args, icon: faCircleInfo } }),
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('status')).toHaveTextContent('The exercise opens tomorrow.');
    },
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { faCircleInfo } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiMessageComponent } from '@tumaet/ui-angular/message';

@Component({
    selector: 'app-example',
    imports: [TumAetUiMessageComponent],
    template: '<tumaet-ui-message severity="info" [icon]="info" text="The exercise opens tomorrow." />',
})
export class ExampleComponent {
    readonly info = faCircleInfo;
}`,
            },
        },
    },
});

/** Use `success` to confirm that changes were saved without interrupting the next edit. */
export const Success = meta.story({
    args: {
        severity: 'success',
        text: 'Your changes have been saved.',
    },
});

/** The close button emits `dismissed`. The message stays visible until your application removes it. */
export const Dismissible = meta.story({
    args: {
        severity: 'success',
        text: 'The lecture was created. You can now edit its details.',
        dismissible: true,
    },
});

/** Use `warn` for an approaching deadline. Screen readers announce it as a polite status update. */
export const Warning = meta.story({
    args: {
        severity: 'warn',
        text: 'The submission deadline is approaching.',
    },
});

/** A failed upload needs immediate attention. Setting `severity="error"` gives the message the `alert` role. */
export const Error = meta.story({
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('alert')).toHaveTextContent('The submission could not be uploaded.');
    },
    args: {
        severity: 'error',
        text: 'The submission could not be uploaded.',
    },
});

/** Use `secondary` for a quiet explanation of missing information, such as a pending assessment. */
export const Secondary = meta.story({
    args: {
        severity: 'secondary',
        text: 'No assessment is available yet.',
    },
});

/** Give a maintenance notice more visual emphasis with `contrast`. It still uses the polite `status` role. */
export const Contrast = meta.story({
    args: {
        severity: 'contrast',
        text: 'Maintenance starts at 22:00.',
    },
});

export const DismissByKeyboard = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    args: { dismissible: true, dismissButtonAriaLabel: 'Dismiss reminder' },
    play: async ({ args, canvas, userEvent }) => {
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'Dismiss reminder' })).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(args.dismissed).toHaveBeenCalledTimes(1);
    },
});
