import { argsToTemplate } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiProgressBarComponent } from './index';

const meta = preview.meta({
    title: 'Feedback/Progress Bar',
    component: TumAetUiProgressBarComponent,
    args: {
        ariaLabel: 'Grading submissions',
        severity: 'primary',
        size: 'default',
        value: 60,
        showValue: true,
        unit: '%',
    },
    argTypes: {
        unit: { control: 'text', if: { arg: 'showValue' } },
        severity: { control: 'select', options: ['primary', 'success', 'warn', 'danger', 'info'] },
        size: { control: 'inline-radio', options: ['small', 'default'] },
        value: { control: { type: 'range', min: 0, max: 100, step: 1 } },
    },
    parameters: { docs: { source: { code: '' } }, layout: 'padded' },
    render: (args) => ({
        props: args,
        template: `
            <div style="max-inline-size: 32rem">
                <strong>{{ ariaLabel }}</strong>
                <tumaet-ui-progress-bar ${argsToTemplate(args)} />
            </div>
        `,
    }),
});

/** Name the task with `ariaLabel` and pass the percentage as `value`. A custom `unit` affects only the visible label. */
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
    template: \`
        <div style="max-inline-size: 32rem">
            <strong>Grading submissions</strong>
            <tumaet-ui-progress-bar ariaLabel="Grading submissions" [value]="60" />
        </div>
    \`,
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Before grading starts the track is empty. Assistive technology still receives a value of zero. */
export const Empty = meta.story({ args: { value: 0 } });

/** At 100%, include the result in the task name so color alone never signals completion. */
export const Complete = meta.story({
    args: { ariaLabel: 'All 20 submissions graded', value: 100, severity: 'success' },
});

Complete.test('reports full progress to assistive technology', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('progressbar', { name: 'All 20 submissions graded' })).toHaveAttribute('aria-valuenow', '100');
});

/** Use a slim track for dense lists. Include the count in the task name when readers need the exact figures. */
export const Small = meta.story({
    args: { ariaLabel: '12 of 20 submissions graded', size: 'small' },
});

Small.test('keeps the percentage accessible without visible text', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const bar = canvas.getByRole('progressbar', { name: '12 of 20 submissions graded' });
    await expect(bar).toHaveAttribute('aria-valuetext', '60%');
    await expect(canvas.getByText('60%')).not.toBeVisible();
});

/** Project a count next to the track when the number of items matters. A short fill still leaves the entire count legible. */
export const GradingQueue = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `
            <div style="max-inline-size: 20rem">
                <strong>Grading submissions</strong>
                <tumaet-ui-progress-bar ariaLabel="Grading submissions" [value]="5">1 of 20</tumaet-ui-progress-bar>
            </div>
        `,
    }),
});
