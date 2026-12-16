import { argsToTemplate } from '@storybook/angular-vite';

import preview from '../../../.storybook/preview';
import { TumAetUiCardComponent } from './tumaet-ui-card.component';

const meta = preview.type<{ args: { body: string; footer: string } }>().meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Data Display/Card',
    component: TumAetUiCardComponent,
    args: {
        header: 'Course progress',
        subheader: 'Software Engineering',
        body: 'You completed 8 of 12 exercises.',
        footer: 'Updated a few seconds ago',
    },
    argTypes: {
        body: { control: 'text', description: 'Body text below the title and subtitle.' },
        footer: { control: 'text', description: 'Supporting text in the `tumAetUiCardFooter` slot.' },
    },
    render: ({ body, footer, ...componentArgs }) => ({
        props: { ...componentArgs, body, footer },
        template: `
            <tumaet-ui-card ${argsToTemplate(componentArgs)} style="width: min(24rem, 100%);">
                <p style="margin: 0;">{{ body }}</p>
                <small tumAetUiCardFooter style="color: var(--tumaet-ui-muted-color);">{{ footer }}</small>
            </tumaet-ui-card>
        `,
    }),
});

/** Place the progress summary in the card body and mark the update time with `tumAetUiCardFooter` to keep it below the summary. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiCardComponent } from '@tumaet/ui-angular/card';

@Component({
    selector: 'app-example',
    imports: [TumAetUiCardComponent],
    template:
        '<tumaet-ui-card header="Course progress" subheader="Software Engineering">' +
        '  <p>You completed 8 of 12 exercises.</p>' +
        '  <small tumAetUiCardFooter>Updated a few seconds ago</small>' +
        '</tumaet-ui-card>',
})
export class ExampleComponent {}`,
            },
        },
    },
});
