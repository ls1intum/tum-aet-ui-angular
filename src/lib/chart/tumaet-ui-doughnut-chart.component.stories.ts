import { componentWrapperDecorator } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';

import { TumAetUiDoughnutChartComponent } from './tumaet-ui-doughnut-chart.component';

const meta = preview.meta({
    id: 'data-doughnut-chart',
    title: 'Charts/Doughnut Chart',
    component: TumAetUiDoughnutChartComponent,
    args: {
        ariaLabel: 'Assessment progress',
        labels: ['Assessed', 'Open', 'Locked'],
        series: [{ label: 'Submissions', data: [64, 28, 8], colors: ['var(--tumaet-ui-state-success)', 'var(--tumaet-ui-state-warning)', 'var(--tumaet-ui-state-danger)'] }],
        config: { legend: { position: 'right' }, tooltip: { label: (item) => `${item.value} submissions` } },
    },
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
    argTypes: {
        ariaLabel: { control: 'text' },
        config: { control: false },
        dataSelect: { control: false },
        labels: { control: 'object' },
        series: { control: 'object' },
    },
    decorators: [componentWrapperDecorator((story) => `<div style="height: 300px">${story}</div>`)],
});

/** Select a status in the legend to hide its slice. The remaining statuses expand to fill the ring. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiDoughnutChartComponent, type TumAetUiDoughnutChartConfig } from '@tumaet/ui-angular/chart';

@Component({
    selector: 'app-example',
    imports: [TumAetUiDoughnutChartComponent],
    template:
        '<div style="height: 300px">' +
        '<tumaet-ui-doughnut-chart ariaLabel="Assessment progress" [labels]="labels" [series]="series" [config]="config" />' +
        '</div>',
})
export class ExampleComponent {
    readonly labels = ['Assessed', 'Open', 'Locked'];
    readonly series = [{
        label: 'Submissions',
        data: [64, 28, 8],
        colors: ['var(--tumaet-ui-state-success)', 'var(--tumaet-ui-state-warning)', 'var(--tumaet-ui-state-danger)'],
    }];
    readonly config: TumAetUiDoughnutChartConfig = {
        legend: { position: 'right' },
        tooltip: { label: (point) => point.value + ' submissions' },
    };
}`,
            },
        },
    },
});

Default.test('names the progress graphic', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Assessment progress' })).toBeVisible();
});

/** Tab into the ring. Left and Right move between visible statuses. Enter or Space selects the focused status. */
export const Interactive = meta.story({
    args: { interactive: true, dataSelect: fn() },
});

Interactive.test('skips hidden slices and activates the focused status once', { tags: ['!dev', '!manifest'] }, async ({ canvas, args, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
    await userEvent.tab({ shift: true });
    await userEvent.tab({ shift: true });
    await expect(canvas.getByRole('button', { name: 'Assessed: 64' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'Locked: 8' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.dataSelect).toHaveBeenCalledTimes(1);
    await expect(args.dataSelect).toHaveBeenCalledWith(expect.objectContaining({ index: 2, label: 'Locked', value: 8 }));
});

/** Set `arcWidth` to 1 to fill the center. A legend below the pie leaves more horizontal space for the chart. */
export const Pie = meta.story({
    args: {
        config: { arcWidth: 1, legend: { position: 'bottom' } },
    },
});

/** Set `arcWidth` to 0.5 for a ring that extends halfway from the outer edge to the center. */
export const ThickRing = meta.story({
    args: {
        config: { arcWidth: 0.5, legend: { position: 'right' } },
    },
});

/** A single positive value fills the ring. To show partial completion, include the remaining amount as a second value. */
export const SingleValue = meta.story({
    args: {
        ariaLabel: 'Course completion',
        labels: ['Completed'],
        series: [{ data: [100], colors: ['var(--tumaet-ui-primary-color)'] }],
        config: { arcWidth: 0.3 },
    },
});
