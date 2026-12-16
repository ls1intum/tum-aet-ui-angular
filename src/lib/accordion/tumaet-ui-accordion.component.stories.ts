import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiTagComponent } from '../tag/tumaet-ui-tag.component';
import { TumAetUiAccordionPanelComponent } from './tumaet-ui-accordion-panel.component';
import { TumAetUiAccordionComponent } from './tumaet-ui-accordion.component';

const meta = preview.type<{ args: { disabled: boolean; wrap: boolean } }>().meta({
    title: 'Data Display/Accordion',
    component: TumAetUiAccordionComponent,
    subcomponents: {
        AccordionPanel: TumAetUiAccordionPanelComponent,
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiAccordionPanelComponent, TumAetUiTagComponent],
        }),
    ],
    args: {
        multiExpandable: false,
        disabled: false,
        wrap: false,
    },
    argTypes: {
        disabled: { control: 'boolean', description: 'Disable every panel.' },
        wrap: { control: 'boolean', description: 'Continue from the last header to the first with the arrow keys.' },
    },
    parameters: { docs: { source: { code: '' } }, layout: 'padded' },
    render: (args) => {
        return {
            props: { ...args },
            template: `
                <tumaet-ui-accordion [multiExpandable]="multiExpandable" [disabled]="disabled" [wrap]="wrap" style="max-width: 40rem;">
                    <tumaet-ui-accordion-panel header="Which programming languages are supported?">
                        Java, Python, C, Swift, Kotlin and more than ten further languages.
                    </tumaet-ui-accordion-panel>
                    <tumaet-ui-accordion-panel>
                        <span tumAetUiAccordionHeader>How does automatic grading work? <tumaet-ui-tag value="New" severity="info" size="sm" /></span>
                        Every submission is built and tested, and the result appears within seconds.
                    </tumaet-ui-accordion-panel>
                    <tumaet-ui-accordion-panel header="Can exams be archived?" [disabled]="true">
                        Archiving is not available for this course.
                    </tumaet-ui-accordion-panel>
                </tumaet-ui-accordion>
            `,
        };
    },
});

/** Opening a question closes the previous answer. The arrow keys can still reach the disabled archive question, but it stays closed. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiAccordionComponent, TumAetUiAccordionPanelComponent } from '@tumaet/ui-angular/accordion';

@Component({
    selector: 'app-example',
    imports: [TumAetUiAccordionComponent, TumAetUiAccordionPanelComponent],
    template:
        '<tumaet-ui-accordion>' +
        '  <tumaet-ui-accordion-panel header="Which programming languages are supported?">' +
        '    Java, Python, C, Swift, Kotlin and more than ten further languages.' +
        '  </tumaet-ui-accordion-panel>' +
        '  <tumaet-ui-accordion-panel header="How does automatic grading work?">' +
        '    Every submission is built and tested, and the result appears within seconds.' +
        '  </tumaet-ui-accordion-panel>' +
        '  <tumaet-ui-accordion-panel header="Can exams be archived?" [disabled]="true">' +
        '    Archiving is not available for this course.' +
        '  </tumaet-ui-accordion-panel>' +
        '</tumaet-ui-accordion>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Set `multiExpandable` to keep several answers open for comparison. */
export const MultiExpandable = meta.story({
    args: {
        multiExpandable: true,
    },
});

export const KeyboardNavigation = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const languages = canvas.getByRole('button', { name: 'Which programming languages are supported?' });
        // The projected header markup, tag included, names the button.
        const grading = canvas.getByRole('button', { name: 'How does automatic grading work? New' });
        const archive = canvas.getByRole('button', { name: 'Can exams be archived?' });

        await userEvent.tab();
        await expect(languages).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(languages).toHaveAttribute('aria-expanded', 'true'));
        await waitFor(() => expect(canvas.getByRole('region', { name: 'Which programming languages are supported?' })).toBeVisible());

        await fireEvent.keyDown(languages, { key: 'ArrowDown', keyCode: 40 });
        await expect(grading).toHaveFocus();
        await fireEvent.keyDown(grading, { key: 'Enter', keyCode: 13 });

        // Opening a panel closes the one that was open.
        await waitFor(() => expect(grading).toHaveAttribute('aria-expanded', 'true'));
        await expect(languages).toHaveAttribute('aria-expanded', 'false');

        // A disabled panel takes focus, so it can be discovered and is announced as unavailable, but does not open.
        await fireEvent.keyDown(grading, { key: 'ArrowDown', keyCode: 40 });
        await expect(archive).toHaveFocus();
        await expect(archive).toHaveAttribute('aria-disabled', 'true');
        await fireEvent.keyDown(archive, { key: 'Enter', keyCode: 13 });
        await expect(archive).toHaveAttribute('aria-expanded', 'false');
        await expect(grading).toHaveAttribute('aria-expanded', 'true');
    },
});
