import { componentWrapperDecorator } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';

import { TumAetUiDoughnutChartComponent } from './tumaet-ui-doughnut-chart.component';

const meta = preview.meta({
    title: 'Data/Doughnut Chart',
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

    play: async ({ canvas }) => {
        await expect(canvas.getByRole('img', { name: 'Assessment progress' })).toBeVisible();
    },
});

export const Pie = meta.story({
    args: {
        config: { arcWidth: 1, legend: { position: 'bottom' } },
    },
});

export const ThickRing = meta.story({
    args: {
        config: { arcWidth: 0.5, legend: { position: 'right' } },
    },
});

export const SingleValue = meta.story({
    args: {
        ariaLabel: 'Course completion',
        labels: ['Completed'],
        series: [{ data: [100], colors: ['var(--tumaet-ui-primary-color)'] }],
        config: { arcWidth: 0.3 },
    },
});
