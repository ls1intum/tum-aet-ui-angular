import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { expect, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { AetAccordion } from './index';

/**
 * Let students check individual answers without leaving the exercise. Import `AetAccordion` for the
 * [SDK Accordion directives](https://ui-sdk.dev/docs/angular/components/accordion) and put the group inside a `data-tumaet` ancestor.
 * Use a heading at the right level for the page and a native button for each question. AET adds the chevron.
 *
 * Give each item a stable string key. Bind `[(value)]` on the group to a `signal<string[]>([])` to read or change the open keys,
 * even in single-item mode. Plain panels retain their DOM while hidden. Add `keepMounted` to keep the SDK’s ARIA links in place from the start.
 * Use `*uiAccordionPanel` for content that should be created on opening and discarded on closing.
 */
@Component({
    selector: 'tumaet-ui-exercise-questions-demo',
    imports: [AetAccordion],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-tumaet': '' },
    template: `
        <div uiAccordion [multiple]="multiple()" [defaultValue]="multiple() ? ['languages', 'grading'] : []" [disabled]="disabled()" style="max-inline-size: 40rem">
            <div uiAccordionItem value="languages">
                <h3 uiAccordionHeader><button uiAccordionTrigger>Which languages can I use?</button></h3>
                <div uiAccordionPanel keepMounted>Submit this exercise in Java or Python.</div>
            </div>
            <div uiAccordionItem value="grading">
                <h3 uiAccordionHeader><button uiAccordionTrigger>How is my submission graded?</button></h3>
                <div *uiAccordionPanel>Each submission runs against the test suite. Open the results to see which tests failed.</div>
            </div>
            <div uiAccordionItem value="solutions" disabled>
                <h3 uiAccordionHeader><button uiAccordionTrigger>Sample solutions (available after the deadline)</button></h3>
                <div uiAccordionPanel keepMounted>Compare your submission with the sample solution.</div>
            </div>
        </div>
    `,
})
class ExerciseQuestions {
    /** Keep several answers open for comparison. */
    readonly multiple = input(false);
    /** Prevent changes while keeping the questions in the tab order. */
    readonly disabled = input(false);
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Data Display/Accordion',
    component: ExerciseQuestions,
    args: { multiple: false, disabled: false },
    argTypes: {
        multiple: { control: 'boolean' },
        disabled: { control: 'boolean' },
    },
    parameters: { docs: { source: { code: '' } }, layout: 'padded' },
});

/** Opening one answer closes the previous one. Tab reaches each question, including unavailable ones. Press Enter or Space to toggle an enabled answer. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { AetAccordion } from '@tumaet/ui-angular/accordion';

@Component({
    selector: 'app-example',
    imports: [AetAccordion],
    host: { 'data-tumaet': '' },
    template: \`
        <div uiAccordion>
            <div uiAccordionItem value="languages">
                <h3 uiAccordionHeader><button uiAccordionTrigger>Which languages can I use?</button></h3>
                <div uiAccordionPanel keepMounted>Submit this exercise in Java or Python.</div>
            </div>
            <div uiAccordionItem value="grading">
                <h3 uiAccordionHeader><button uiAccordionTrigger>How is my submission graded?</button></h3>
                <div *uiAccordionPanel>Each submission runs against the test suite. Open the results to see which tests failed.</div>
            </div>
            <div uiAccordionItem value="solutions" disabled>
                <h3 uiAccordionHeader><button uiAccordionTrigger>Sample solutions (available after the deadline)</button></h3>
                <div uiAccordionPanel keepMounted>Compare your submission with the sample solution.</div>
            </div>
        </div>
    \`,
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Set `multiple` and pass both keys to `defaultValue` to start with both answers open for comparison. */
export const MultiExpandable = meta.story({
    args: { multiple: true },
});

export const KeyboardNavigation = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const languages = canvas.getByRole('button', { name: 'Which languages can I use?' });
        const grading = canvas.getByRole('button', { name: 'How is my submission graded?' });
        const solutions = canvas.getByRole('button', { name: /Sample solutions/ });

        await userEvent.tab();
        await expect(languages).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        const answer = await canvas.findByRole('region', { name: 'Which languages can I use?' });
        await waitFor(() => expect(answer.clientHeight).toBe(answer.scrollHeight));

        await userEvent.tab();
        await expect(grading).toHaveFocus();
        await userEvent.keyboard(' ');
        await waitFor(() => expect(grading).toHaveAttribute('aria-expanded', 'true'));
        await expect(languages).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(answer).toHaveAttribute('hidden'));
        const details = canvas.getByRole('region', { name: 'How is my submission graded?' });
        await waitFor(() => expect(details.clientHeight).toBe(details.scrollHeight));

        await userEvent.tab();
        await expect(solutions).toHaveFocus();
        await expect(solutions).toHaveAttribute('aria-disabled', 'true');
        await userEvent.keyboard('{Enter}');
        await expect(solutions).toHaveAttribute('aria-expanded', 'false');
        await expect(grading).toHaveAttribute('aria-expanded', 'true');

        await userEvent.tab({ shift: true });
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(details).not.toBeInTheDocument());
        await expect(grading).toHaveFocus();
    },
});
