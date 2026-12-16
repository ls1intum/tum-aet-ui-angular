import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiSplitterComponent } from './tumaet-ui-splitter.component';

const meta = preview.meta({
    title: 'Layout/Splitter',
    component: TumAetUiSplitterComponent,
    args: { layout: 'horizontal', panelSizes: [60, 40], minSizes: [20, 20], ariaLabel: 'Resize workspace panels', collapsedSecondSize: undefined, gutterSize: undefined },
    parameters: { docs: { source: { code: '' } }, layout: 'padded', controls: { include: ['layout', 'ariaLabel', 'panelSizes', 'minSizes', 'gutterSize', 'collapsedSecondSize'] } },
    argTypes: {
        layout: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
        gutterSize: { control: { type: 'number', min: 1 } },
        collapsedSecondSize: { control: 'text' },
    },
    render: (args) => ({
        props: args,
        template: `<div style="height: 24rem; width: 100%;">
            <tumaet-ui-splitter [layout]="layout" [panelSizes]="panelSizes" [minSizes]="minSizes" [ariaLabel]="ariaLabel" [gutterSize]="gutterSize" [collapsedSecondSize]="collapsedSecondSize">
                <ng-template #panel><section style="padding: 1rem;"><h2>Workspace</h2><p>Drag or focus the divider to resize the panels.</p><button type="button">Edit submission</button></section></ng-template>
                <ng-template #panel><section style="padding: 1rem;"><h2>Instructions</h2><p>Both panels retain their contents while resizing.</p></section></ng-template>
            </tumaet-ui-splitter>
        </div>`,
    }),
});

export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiSplitterComponent } from '@tumaet/ui-angular/splitter';

@Component({
    selector: 'app-example',
    imports: [TumAetUiSplitterComponent],
    template:
        '<div style="height: 24rem;">' +
        '  <tumaet-ui-splitter [panelSizes]="[60, 40]" [minSizes]="[20, 20]" ariaLabel="Resize workspace panels">' +
        '    <ng-template #panel>' +
        '      <h2>Workspace</h2><p>Drag or focus the divider to resize the panels.</p>' +
        '      <button type="button">Edit submission</button>' +
        '    </ng-template>' +
        '    <ng-template #panel><h2>Instructions</h2><p>Both panels retain their contents while resizing.</p></ng-template>' +
        '  </tumaet-ui-splitter>' +
        '</div>',
})
export class ExampleComponent {}`,
            },
        },
    },
    play: async ({ canvas, userEvent }) => {
        const separator = canvas.getByRole('separator', { name: 'Resize workspace panels' });
        await expect(separator).toHaveAttribute('aria-orientation', 'vertical');
        await expect(separator).toHaveAttribute('aria-valuenow', '60');
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'Edit submission' })).toHaveFocus();
        await userEvent.tab();
        await expect(separator).toHaveFocus();
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(separator).toHaveAttribute('aria-valuenow', '62'));
    },
});

export const Vertical = meta.story({ args: { layout: 'vertical' } });

export const CollapsedSecondPanel = meta.story({ args: { collapsedSecondSize: '3rem' } });

export const Nested = meta.story({
    parameters: {
        controls: { disable: true },
        docs: {
            description: {
                story: 'A splitter can sit in a panel of another one. Each divider keeps the resize cursor of its own direction.',
            },
        },
    },
    render: () => ({
        template: `<div style="height: 24rem; width: 100%;">
            <tumaet-ui-splitter layout="vertical" [panelSizes]="[65, 35]" ariaLabel="Resize editor and output">
                <ng-template #panel>
                    <tumaet-ui-splitter [panelSizes]="[30, 70]" ariaLabel="Resize files and editor">
                        <ng-template #panel><section style="padding: 1rem;"><h2>Files</h2></section></ng-template>
                        <ng-template #panel><section style="padding: 1rem;"><h2>Editor</h2></section></ng-template>
                    </tumaet-ui-splitter>
                </ng-template>
                <ng-template #panel><section style="padding: 1rem;"><h2>Output</h2></section></ng-template>
            </tumaet-ui-splitter>
        </div>`,
    }),
    play: async ({ canvas }) => {
        await expect(getComputedStyle(canvas.getByRole('separator', { name: 'Resize editor and output' })).cursor).toBe('ns-resize');
        await expect(getComputedStyle(canvas.getByRole('separator', { name: 'Resize files and editor' })).cursor).toBe('ew-resize');
    },
});
