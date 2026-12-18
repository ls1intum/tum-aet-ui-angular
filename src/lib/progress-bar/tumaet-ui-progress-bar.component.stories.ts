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

/** Give the task an `ariaLabel` and pass its percentage as `value`. Changing `unit` affects only the label. */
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

/** At zero the bar has no fill or visible label. Assistive technology still receives a value of 0. */
export const Empty = meta.story({
    args: {
        value: 0,
    },
});

/** Set `value` to 100 when the task finishes. The fill spans the track and `aria-valuenow` reports 100. */
export const Complete = meta.story({
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('progressbar', { name: 'Course completion' })).toHaveAttribute('aria-valuenow', '100');
    },
    args: {
        value: 100,
    },
});

/** Use `size="small"` in a table cell. The slim bar hides the inline label, so place a visible percentage beside it if needed. */
export const Small = meta.story({
    args: {
        size: 'small',
        severity: 'success',
    },
});
