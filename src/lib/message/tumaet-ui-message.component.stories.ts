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

export const Success = meta.story({
    args: {
        severity: 'success',
        text: 'Your changes have been saved.',
    },
});

/** The host removes the message when it receives dismissed. */
export const Dismissible = meta.story({
    args: {
        severity: 'success',
        text: 'The lecture was created. You can now edit its details.',
        dismissible: true,
    },
});

export const Warning = meta.story({
    args: {
        severity: 'warn',
        text: 'The submission deadline is approaching.',
    },
});

export const Error = meta.story({
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('alert')).toHaveTextContent('The submission could not be uploaded.');
    },
    args: {
        severity: 'error',
        text: 'The submission could not be uploaded.',
    },
});

export const Secondary = meta.story({
    args: {
        severity: 'secondary',
        text: 'No assessment is available yet.',
    },
});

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
