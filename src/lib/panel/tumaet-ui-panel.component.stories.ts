import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiTagComponent } from '../tag';
import { TumAetUiPanelComponent } from './tumaet-ui-panel.component';

const meta = preview.type<{ args: { content: string } }>().meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Data Display/Panel',
    component: TumAetUiPanelComponent,
    args: {
        header: 'Submission checklist',
        content: 'Run the tests and include a short explanation of your solution.',
        toggleable: true,
        collapsed: false,
    },
    argTypes: {
        content: { control: 'text', description: 'Text below the panel header.' },
        collapsed: { control: 'boolean', if: { arg: 'toggleable' } },
        toggleAriaLabel: { control: 'text', if: { arg: 'toggleable' } },
        collapsedChange: { control: false },
    },
    decorators: [moduleMetadata({ imports: [TumAetUiTagComponent] })],
    render: ({ content, ...args }) => {
        return {
            props: {
                ...args,
                content,
            },
            template: `
                <tumaet-ui-panel
                    [(collapsed)]="collapsed"
                    ${argsToTemplate(args, { exclude: ['collapsed'] })}
                    style="width: min(28rem, 100%);"
                >
                    <p style="margin: 0;">{{ content }}</p>
                </tumaet-ui-panel>
            `,
        };
    },
});

/** Students can hide the checklist while they work. Bind `[(collapsed)]` to remember whether they closed it. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiPanelComponent } from '@tumaet/ui-angular/panel';

@Component({
    selector: 'app-example',
    imports: [TumAetUiPanelComponent],
    template:
        '<tumaet-ui-panel header="Submission checklist" toggleable [(collapsed)]="collapsed">' +
        '  <p>Run the tests and include a short explanation of your solution.</p>' +
        '</tumaet-ui-panel>',
})
export class ExampleComponent {
    readonly collapsed = signal(false);
}`,
            },
        },
    },
});

/** Keep critical instructions visible by omitting `toggleable`. */
export const AlwaysVisible = meta.story({
    args: { header: 'Submission deadline', content: 'Submit by Friday at 17:00. Late work cannot be graded.', toggleable: false },
});

/** Use `tumAetUiPanelHeader` to add a due date beside the title. Set `toggleAriaLabel` to name the button independently of the tag. */
export const Toggleable = meta.story({
    name: 'Projected header',
    // The example names the toggle after the header, so its own control would change nothing.
    argTypes: {
        toggleAriaLabel: { control: false },
    },
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-panel [(collapsed)]="collapsed" [toggleable]="toggleable" [toggleAriaLabel]="header" style="width: min(28rem, 100%);">
                <span tumAetUiPanelHeader style="display: flex; align-items: center; gap: 0.5rem;">
                    {{ header }} <tumaet-ui-tag value="Due tomorrow" severity="warn" size="sm" />
                </span>
                <p style="margin: 0;">{{ content }}</p>
            </tumaet-ui-panel>
        `,
    }),
});

/** Start with `collapsed` set to true to show only the header. Enter or Space toggles the details and keeps focus on the button. */
export const Collapsed = meta.story({
    args: {
        collapsed: true,
        toggleable: true,
    },
    play: async ({ canvas, userEvent }) => {
        const toggle = canvas.getByRole('button', { name: 'Submission checklist' });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await userEvent.tab();
        await expect(toggle).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(canvas.getByRole('region', { name: 'Submission checklist' })).toBeVisible());
        await userEvent.keyboard(' ');
        await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'));
        await waitFor(() => expect(canvas.queryByRole('region', { name: 'Submission checklist' })).not.toBeInTheDocument());
        await expect(toggle).toHaveFocus();
    },
});
