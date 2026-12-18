import { Directive, ElementRef, afterNextRender, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { inlineControlStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiCheckboxComponent } from '../checkbox';
import { TumAetUiProgressBarComponent } from '../progress-bar';
import { TumAetUiRadioButtonComponent } from '../radio-button';
import { TumAetUiSelectButtonComponent } from '../select-button';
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

Default.test('toggles once with Space', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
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
});

export const RightToLeft = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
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
});

Disabled.test('keeps the checked switch disabled', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const control = canvas.getByRole('switch', { name: 'Email notifications' });
    await expect(control).toBeDisabled();
    await expect(control).toBeChecked();
});

// Reproduce a parent measuring its children before ngModel delivers their stored values.
@Directive({ selector: '[tumAetUiMeasureOnMount]' })
class MeasureOnMount {
    constructor() {
        const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
        afterNextRender({ read: () => host.getBoundingClientRect() });
    }
}

export const RestoredSettings = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    decorators: [
        moduleMetadata({ imports: [MeasureOnMount, TumAetUiCheckboxComponent, TumAetUiRadioButtonComponent, TumAetUiProgressBarComponent, TumAetUiSelectButtonComponent] }),
    ],
    render: () => ({
        template: `
            <div tumAetUiMeasureOnMount style="--tumaet-ui-state-duration: 10s; --tumaet-ui-panel-enter-duration: 10s; --tumaet-ui-progress-bar-transition-duration: 10s">
                <label><tumaet-ui-toggle-switch [ngModel]="true" /> Notifications</label>
                <label><tumaet-ui-checkbox [ngModel]="true" /> Include summary</label>
                <label><tumaet-ui-radio-button [ngModel]="true" [value]="true" /> Daily</label>
                <tumaet-ui-select-button aria-label="Interval" [options]="['Day', 'Week']" [allowEmpty]="false" [ngModel]="'Week'" />
                <tumaet-ui-progress-bar ariaLabel="Setup" [value]="60" />
            </div>
        `,
    }),
    play: async ({ canvas, canvasElement, userEvent }) => {
        const control = canvas.getByRole('switch', { name: 'Notifications' });
        await expect(control).toBeChecked();
        await expect(canvas.getByRole('checkbox', { name: 'Include summary' })).toBeChecked();
        await expect(canvas.getByRole('radio', { name: 'Daily' })).toBeChecked();
        await expect(canvas.getByRole('radio', { name: 'Week' })).toBeChecked();
        const bar = canvas.getByRole('progressbar', { name: 'Setup' });
        const track = bar.querySelector('[data-slot="progress-track"]')!;
        const fill = bar.querySelector('[data-slot="progress-indicator"]')!;
        await expect(fill.getBoundingClientRect().width / track.getBoundingClientRect().width).toBeCloseTo(0.6);
        await expect(canvasElement.getAnimations({ subtree: true })).toHaveLength(0);

        await userEvent.tab();
        await expect(control).toHaveFocus();
        await userEvent.keyboard(' ');
        await expect(control).not.toBeChecked();
        if (matchMedia('(prefers-reduced-motion: no-preference)').matches) {
            const thumb = control.querySelector('[data-slot="switch-thumb"]')!;
            await expect(thumb.getAnimations()).toHaveLength(1);
        }
    },
});
