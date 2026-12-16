import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiTagComponent } from '../tag/tumaet-ui-tag.component';
import { TumAetUiPanelComponent } from './tumaet-ui-panel.component';

const meta = preview.type<{ args: { content: string } }>().meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Data Display/Panel',
    component: TumAetUiPanelComponent,
    args: {
        header: 'Exercise details',
        content: 'Review the problem statement, due date, and grading criteria.',
        toggleable: false,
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

/** Keep essential details visible by leaving `toggleable` off. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiPanelComponent } from '@tumaet/ui-angular/panel';

@Component({
    selector: 'app-example',
    imports: [TumAetUiPanelComponent],
    template:
        '<tumaet-ui-panel header="Exercise details">' +
        '  <p>Review the problem statement, due date, and grading criteria.</p>' +
        '</tumaet-ui-panel>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Use `tumAetUiPanelHeader` to add a due date beside the title. Set `toggleAriaLabel` to name the button independently of the tag. */
export const Toggleable = meta.story({
    args: {
        toggleable: true,
    },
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
        const toggle = canvas.getByRole('button', { name: 'Exercise details' });
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await userEvent.tab();
        await expect(toggle).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(canvas.getByRole('region', { name: 'Exercise details' })).toBeVisible());
        await userEvent.keyboard(' ');
        await waitFor(() => expect(toggle).toHaveAttribute('aria-expanded', 'false'));
        await expect(canvas.queryByRole('region', { name: 'Exercise details' })).not.toBeInTheDocument();
        await expect(toggle).toHaveFocus();
    },
});
