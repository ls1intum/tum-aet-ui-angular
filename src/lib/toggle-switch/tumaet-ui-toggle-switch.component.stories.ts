import { FormsModule } from '@angular/forms';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { inlineControlStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiToggleSwitchComponent } from './tumaet-ui-toggle-switch.component';

interface ToggleSwitchStoryArgs {
    label: string;
    enabled: boolean;
    disabled: boolean;
    changed: (checked: boolean) => void;
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Toggle Switch',
    component: TumAetUiToggleSwitchComponent,
    args: {
        label: 'Email notifications',
        enabled: false,
        disabled: false,
        changed: fn(),
    },
    argTypes: {
        enabled: { name: 'Initially on', control: 'boolean', description: 'Starting value bound through `ngModel`.' },
        inputId: { control: false },
        ariaLabel: { control: false },
        ariaLabelledBy: { control: false },
        changed: { control: false },
    },
    decorators: [
        inlineControlStoryDecorator,
        moduleMetadata({
            imports: [FormsModule],
        }),
    ],
    render: (args: ToggleSwitchStoryArgs) => {
        return {
            props: { ...args, fieldId: storyId('notifications') },
            template: `
                <label [for]="fieldId">
                    {{ label }}
                    <tumaet-ui-toggle-switch
                        [inputId]="fieldId"
                        [(ngModel)]="enabled"
                        [disabled]="disabled"
                        (changed)="changed($event)"
                    />
                </label>
            `,
        };
    },
});

/** Bind the setting with `[(ngModel)]`. The label targets the switch button by `inputId`. Click the label or focus the switch and press Space. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TumAetUiToggleSwitchComponent } from '@tumaet/ui-angular/toggle-switch';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [FormsModule, TumAetUiToggleSwitchComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<label for="notifications">Email notifications ' +
        '<tumaet-ui-toggle-switch inputId="notifications" [(ngModel)]="enabled" /></label>',
})
export class ExampleComponent {
    enabled = false;
}`,
            },
        },
    },
});

export const KeyboardToggle = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const control = canvas.getByRole('switch', { name: 'Email notifications' });
        await userEvent.tab();
        await expect(control).toHaveFocus();
        await userEvent.keyboard(' ');
        await expect(control).toBeChecked();
        await expect(args.changed).toHaveBeenCalledWith(true);
        await userEvent.keyboard(' ');
        await expect(control).not.toBeChecked();
        await expect(args.changed).toHaveBeenLastCalledWith(false);
        await userEvent.click(canvas.getByText('Email notifications'));
        await expect(control).toBeChecked();
        await expect(args.changed).toHaveBeenCalledTimes(3);
    },
});

export const RightToLeft = meta.story({
    tags: ['!dev', '!autodocs'],
    render: (args) => ({
        props: args,
        template: `
            <label dir="rtl">
                {{ label }}
                <tumaet-ui-toggle-switch [(ngModel)]="enabled" />
            </label>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        const control = canvas.getByRole('switch', { name: 'Email notifications' });
        const thumb = control.querySelector('[data-slot="switch-thumb"]')!;
        const track = control.getBoundingClientRect();
        const off = thumb.getBoundingClientRect();
        await expect(off.left).toBeGreaterThan(track.left + track.width / 2 - off.width / 2);
        await userEvent.click(control);
        await expect(control).toBeChecked();
        await waitFor(() => expect(thumb.getBoundingClientRect().left - track.left).toBeCloseTo(track.right - off.right, 0));
    },
});

/** Restore a saved preference by setting the model to `true`. Only a user toggle emits `changed`. */
export const On = meta.story({
    args: {
        enabled: true,
    },
});

/** Keep the switch on and set `disabled` when notifications are mandatory. */
export const Disabled = meta.story({
    args: {
        enabled: true,
        disabled: true,
    },
    play: async ({ canvas }) => {
        const control = canvas.getByRole('switch', { name: 'Email notifications' });
        await expect(control).toBeDisabled();
        await expect(control).toBeChecked();
    },
});
