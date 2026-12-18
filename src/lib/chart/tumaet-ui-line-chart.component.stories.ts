import { componentWrapperDecorator } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { expect, fn } from 'storybook/test';

import { TumAetUiLineChartComponent } from './tumaet-ui-line-chart.component';

const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];

const meta = preview.meta({
    id: 'data-line-chart',
    title: 'Charts/Line Chart',
    component: TumAetUiLineChartComponent,
    args: {
        ariaLabel: 'Active students',
        labels: weeks,
        series: [{ label: 'Active students', data: [42, 51, 47, 63, 58, 71], color: 'var(--tumaet-ui-primary-color)' }],
        config: { yAxis: { label: 'Students' }, monotone: true },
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
    decorators: [componentWrapperDecorator((story) => `<div style="height: 320px">${story}</div>`)],
});

/** Set `monotone` to smooth the line between weekly counts without introducing extra peaks or dips. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiLineChartComponent, type TumAetUiLineChartConfig } from '@tumaet/ui-angular/chart';

@Component({
    selector: 'app-example',
    imports: [TumAetUiLineChartComponent],
    template:
        '<div style="height: 320px">' +
        '<tumaet-ui-line-chart ariaLabel="Active students" [labels]="labels" [series]="series" [config]="config" />' +
        '</div>',
})
export class ExampleComponent {
    readonly labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'];
    readonly series = [{ label: 'Active students', data: [42, 51, 47, 63, 58, 71], color: 'var(--tumaet-ui-primary-color)' }];
    readonly config: TumAetUiLineChartConfig = { yAxis: { label: 'Students' }, monotone: true };
}`,
            },
        },
    },
});

Default.test('names the activity graphic', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('img', { name: 'Active students' })).toBeVisible();
});

/** Tab into the plot once. Left and Right move between weeks, Home and End reach the endpoints, and Enter or Space selects the focused week. */
export const Interactive = meta.story({
    args: {
        dataSelect: fn(),
        interactive: true,
    },
});

Interactive.test('activates the focused point by keyboard and pointer', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const firstPoint = await canvas.findByRole('button', { name: 'Week 1: 42' });
    await expect(canvas.getByRole('group', { name: 'Active students' })).toBeVisible();
    await userEvent.tab();
    await expect(firstPoint).toHaveFocus();

    await userEvent.keyboard('{End}{ArrowLeft}');
    await expect(canvas.getByRole('button', { name: 'Week 5: 58' })).toHaveFocus();
    await userEvent.keyboard(' ');
    await expect(args.dataSelect).toHaveBeenCalledTimes(1);
    await expect(args.dataSelect).toHaveBeenCalledWith(expect.objectContaining({ seriesIndex: 0, index: 4, label: 'Week 5', value: 58 }));
    await userEvent.keyboard('{Home}{Enter}');
    await expect(args.dataSelect).toHaveBeenCalledTimes(2);
    await expect(args.dataSelect).toHaveBeenLastCalledWith(expect.objectContaining({ index: 0, value: 42 }));
});

/** Mark the course average with `referenceLine` to draw a dashed benchmark that stays out of the legend and tooltips. */
export const MultipleSeriesWithReferenceLine = meta.story({
    args: {
        ariaLabel: 'Exercise scores',
        series: [
            { label: 'Your score', data: [62, 71, 55, 88, 79, 92], color: 'var(--tumaet-ui-primary-color)' },
            { label: 'Average', data: [58, 64, 60, 72, 70, 75], color: 'hsl(45, 80%, 45%)' },
            { label: 'Best score', data: [90, 95, 88, 99, 96, 100], color: 'hsl(140, 55%, 40%)' },
            { label: 'Course average', data: [72, 72, 72, 72, 72, 72], color: 'var(--tumaet-ui-muted-color)', referenceLine: true },
        ],
        config: {
            legend: { position: 'right' },
            yAxis: { label: 'Score', min: 0, max: 100, tickFormatter: (value) => `${value}%` },
        },
    },
});

/** Use `undefined` for missing weeks. Left and Right skip gaps. Up and Down switch series at the nearest week with a measurement. */
export const WithGaps = meta.story({
    args: {
        ariaLabel: 'Submissions with missing weeks',
        interactive: true,
        series: [
            { label: 'This term', data: [30, undefined, 55, 60, undefined, 72], color: 'var(--tumaet-ui-primary-color)' },
            { label: 'Last term', data: [27, 35, undefined, undefined, 49, 64], color: 'var(--tumaet-ui-muted-color)' },
        ],
        config: { yAxis: { label: 'Submissions' }, legend: { position: 'bottom' } },
    },
});

WithGaps.test('skips missing points during navigation', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await canvas.findByRole('button', { name: 'This term, Week 1: 30' });
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expect(canvas.getByRole('button', { name: 'This term, Week 3: 55' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect(canvas.getByRole('button', { name: 'Last term, Week 2: 35' })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'This term' })).toHaveFocus();
    await expect(canvas.getByRole('table', { name: 'Submissions with missing weeks' })).toBeInTheDocument();
});

/** Set `spanGaps` to connect known values across missing weeks. Only weeks with measurements get a point. */
export const SpanningGaps = meta.story({
    args: {
        ariaLabel: 'Submissions spanning missing weeks',
        series: [{ label: 'Submissions', data: [30, undefined, 55, 60, undefined, 72], color: 'var(--tumaet-ui-primary-color)' }],
        config: { yAxis: { label: 'Submissions' }, spanGaps: true, monotone: true },
    },
});
