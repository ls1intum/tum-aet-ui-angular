import preview from '../../../.storybook/preview';

import { TumAetUiSkeletonComponent, type TumAetUiSkeletonShape } from './tumaet-ui-skeleton.component';

const shapes: TumAetUiSkeletonShape[] = ['rectangle', 'circle'];

const meta = preview.meta({
    title: 'Feedback/Skeleton',
    component: TumAetUiSkeletonComponent,
    args: {
        shape: 'rectangle',
    },
    argTypes: {
        shape: {
            control: 'select',
            options: shapes,
        },
    },
    render: (args) => ({
        props: args,
        template: `<div role="status" aria-busy="true" aria-label="Loading results">
            <tumaet-ui-skeleton [shape]="shape" [style.width]="shape === 'circle' ? '3rem' : '12rem'" style="height: 3rem" />
        </div>`,
    }),
    parameters: { docs: { source: { code: '' } } },
});

/** Size the placeholder to match the content it will replace. Use equal width and height for a circle. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiSkeletonComponent } from '@tumaet/ui-angular/skeleton';

@Component({
    selector: 'app-example',
    imports: [TumAetUiSkeletonComponent],
    template:
        '<div role="status" aria-busy="true" aria-label="Loading results">' +
        '<tumaet-ui-skeleton shape="rectangle" style="width: 12rem; height: 3rem" />' +
        '</div>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Combine a circle and three lines to reserve space for a row. Mark their shared container as busy so it has one loading status. */
export const ListRow = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `
            <div role="status" aria-busy="true" aria-label="Loading results" style="display: flex; gap: 1rem; align-items: flex-start; width: min(24rem, 90vw)">
                <tumaet-ui-skeleton shape="circle" style="width: 2.5rem; height: 2.5rem; flex-shrink: 0" />
                <div style="display: flex; flex-direction: column; gap: 0.5rem; flex-grow: 1">
                    <tumaet-ui-skeleton style="width: 45%; height: 1rem" />
                    <tumaet-ui-skeleton style="width: 65%; height: 0.75rem" />
                    <tumaet-ui-skeleton style="width: 80%; height: 0.75rem" />
                </div>
            </div>
        `,
    }),
});
