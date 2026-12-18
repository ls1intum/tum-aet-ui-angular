import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';

import { TumAetUiProgressSpinnerComponent } from './tumaet-ui-progress-spinner.component';

const meta = preview.meta({
    title: 'Feedback/Progress Spinner',
    component: TumAetUiProgressSpinnerComponent,
    args: {
        ariaLabel: 'Loading course data',
    },
    parameters: { docs: { source: { code: '' } } },
});

/** When the total work is unknown, name the task in `ariaLabel` so screen readers can identify what is loading. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiProgressSpinnerComponent } from '@tumaet/ui-angular/progress-spinner';

@Component({
    selector: 'app-example',
    imports: [TumAetUiProgressSpinnerComponent],
    template: '<tumaet-ui-progress-spinner ariaLabel="Loading course data" />',
})
export class ExampleComponent {}`,
            },
        },
    },
});

Default.test('announces loading as a named status', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('status', { name: 'Loading course data' })).toHaveAttribute('aria-busy', 'true');
});
