import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';

import { TumAetUiProgressBarComponent } from './tumaet-ui-progress-bar.component';

const meta = preview.meta({
    title: 'Feedback/Progress Bar',
    component: TumAetUiProgressBarComponent,
    args: {
        ariaLabel: 'Course completion',
        severity: 'primary',
        size: 'default',
        value: 60,
        showValue: true,
        unit: '%',
    },
    argTypes: {
        unit: { control: 'text', if: { arg: 'showValue' } },
        severity: {
            control: 'select',
            options: ['primary', 'success', 'warn', 'danger', 'info'],
        },
        size: {
            control: 'inline-radio',
            options: ['small', 'default'],
        },
        value: {
            control: {
                type: 'range',
                min: 0,
                max: 100,
                step: 1,
            },
        },
    },
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
});

export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiProgressBarComponent } from '@tumaet/ui-angular/progress-bar';

@Component({
    selector: 'app-example',
    imports: [TumAetUiProgressBarComponent],
    template: '<tumaet-ui-progress-bar ariaLabel="Course completion" [value]="60" />',
})
export class ExampleComponent {}`,
            },
        },
    },
});

export const Empty = meta.story({
    args: {
        value: 0,
    },
});

export const Complete = meta.story({
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('progressbar', { name: 'Course completion' })).toHaveAttribute('aria-valuenow', '100');
    },
    args: {
        value: 100,
    },
});

export const Small = meta.story({
    args: {
        size: 'small',
        severity: 'success',
    },
});
