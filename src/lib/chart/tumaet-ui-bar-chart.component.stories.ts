import { componentWrapperDecorator } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { expect, fn } from 'storybook/test';

import { TumAetUiBarChartComponent } from './tumaet-ui-bar-chart.component';

const scoreBuckets = ['[0, 20)', '[20, 40)', '[40, 60)', '[60, 80)', '[80, 100]'];

const meta = preview.meta({
    id: 'data-bar-chart',
    title: 'Charts/Bar Chart',
    component: TumAetUiBarChartComponent,
    args: {
        ariaLabel: 'Score distribution',
        labels: scoreBuckets,
        series: [{ label: 'Students', data: [4, 9, 18, 27, 12], color: 'var(--tumaet-ui-primary-color)' }],
        config: {
            yAxis: { label: 'Students' },
            xAxis: { label: 'Score' },
            tooltip: { label: (item) => `${item.value} students` },
        },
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

/** Match each score range in `labels` to the student count at the same index in `series[0].data`. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiBarChartComponent, type TumAetUiBarChartConfig } from '@tumaet/ui-angular/chart';

@Component({
    selector: 'app-example',
    imports: [TumAetUiBarChartComponent],
    template:
        '<div style="height: 320px">' +
        '<tumaet-ui-bar-chart ariaLabel="Score distribution" [labels]="labels" [series]="series" [config]="config" />' +
        '</div>',
})
export class ExampleComponent {
    readonly labels = ['[0, 20)', '[20, 40)', '[40, 60)', '[60, 80)', '[80, 100]'];
    readonly series = [{ label: 'Students', data: [4, 9, 18, 27, 12], color: 'var(--tumaet-ui-primary-color)' }];
    readonly config: TumAetUiBarChartConfig = {
        xAxis: { label: 'Score' },
        yAxis: { label: 'Students' },
        tooltip: { label: (point) => point.value + ' students' },
    };
}`,
            },
        },
    },

    play: async ({ canvas }) => {
        await expect(canvas.getByRole('img', { name: 'Score distribution' })).toBeVisible();
    },
});

/** Set `interactive` to let readers tab to each bar. Enter or Space emits `dataSelect` with the score range and student count. */
export const Interactive = meta.story({
    args: {
        dataSelect: fn(),
        interactive: true,
    },
    play: async ({ args, canvas, userEvent }) => {
        const firstBar = await canvas.findByRole('button', { name: '[0, 20): 4' });
        await expect(canvas.getByRole('group', { name: 'Score distribution' })).toBeVisible();
        await userEvent.tab();
        await expect(firstBar).toHaveFocus();

        await userEvent.keyboard('{Enter}');
        await expect(args.dataSelect).toHaveBeenCalledWith(expect.objectContaining({ seriesIndex: 0, index: 0, label: '[0, 20)', value: 4 }));
    },
});

/** Format the exercise completion rates with `dataLabels.formatter` to show percentages on the bars. `percentScale` adds the axis units. */
export const WithDataLabels = meta.story({
    args: {
        ariaLabel: 'Completion rate by exercise',
        labels: ['Sorting', 'Trees', 'Graphs', 'Hashing', 'Matching'],
        config: {
            percentScale: true,
            dataLabels: { formatter: (value) => `${value}%` },
            tooltip: { label: (item) => `${item.value}%` },
        },
        series: [{ label: 'Completion rate', data: [8, 15, 34, 51, 22], color: 'var(--tumaet-ui-primary-color)' }],
    },
});

/** Stack the test cases to compare how much each contributes to the total weight with and without a bonus. */
export const StackedHorizontal = meta.story({
    args: {
        ariaLabel: 'Test case weights',
        labels: ['Weight', 'Weight and bonus'],
        series: [
            { label: 'testSortStable', data: [40, 30], color: 'hsl(0, 55%, 50%)' },
            { label: 'testMergeSort', data: [35, 45], color: 'hsl(120, 55%, 50%)' },
            { label: 'testEdgeCases', data: [25, 25], color: 'hsl(240, 55%, 50%)' },
        ],
        config: {
            horizontal: true,
            stacked: true,
            percentScale: true,
            legend: { position: 'bottom' },
            tooltip: { title: (items) => items[0].seriesLabel ?? '', label: (item) => `${item.value.toFixed(2)}%` },
        },
    },
});

/** Give each semester its own series to compare scores side by side. Select a semester in the legend to hide or restore it. */
export const GroupedSeries = meta.story({
    args: {
        ariaLabel: 'Average score per exercise type',
        labels: ['Quiz', 'Modeling', 'Programming', 'Text'],
        series: [
            { label: 'Winter 25/26', data: [82, 64, 71, 77], color: 'var(--tumaet-ui-primary-color)' },
            { label: 'Summer 26', data: [88, 59, 76, 74], color: 'hsl(200, 55%, 45%)' },
        ],
        config: { legend: { position: 'right' }, yAxis: { max: 100 } },
    },
});

/** As the chart narrows, long exercise names rotate or shorten to fit the available space. */
export const ManyCategories = meta.story({
    args: {
        ariaLabel: 'Submissions per exercise',
        labels: ['Sorting Algorithms', 'Binary Trees', 'Graph Traversal', 'Dynamic Programming', 'Hash Tables', 'String Matching', 'Greedy Algorithms'],
        series: [{ label: 'Submissions', data: [120, 98, 87, 64, 110, 73, 91], color: 'var(--tumaet-ui-primary-color)' }],
        config: { yAxis: { label: 'Submissions' } },
    },
});
