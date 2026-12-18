import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiSplitterParts } from './index';

/**
 * Read a submission alongside draft feedback. Import `TumAetUiSplitterParts` for the
 * [SDK Resizable directives](https://ui-sdk.dev/docs/angular/components/resizable).
 * Place the group under a `data-tumaet` ancestor, name each handle and give stacked panes a definite height.
 *
 * Bind `[(layout)]` to an array of percentages for application-controlled sizes. For automatic persistence,
 * give the group an `autoSaveId` and each panel a stable `id` instead. Use `(layoutCommit)` to save once
 * per interaction. Escape restores the original split during a drag. A browser pointer cancellation commits
 * the last position in this SDK version.
 */
@Component({
    selector: 'tumaet-ui-submission-review',
    imports: [TumAetUiSplitterParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-tumaet': '' },
    template: `
        <div uiResizable [orientation]="orientation()" [step]="step()" [attr.dir]="direction()" style="height: 20rem">
            <section uiResizablePanel [defaultSize]="60" [minSize]="20">
                <div style="padding: 1rem">
                    <strong>Submission</strong>
                    <p>How can you find a repeated student ID in a list?</p>
                    <blockquote>Keep a set of IDs. Stop when the next ID is already in the set.</blockquote>
                </div>
            </section>
            <div uiResizableHandle aria-label="Resize submission"></div>
            <section uiResizablePanel [minSize]="20" [collapsible]="collapsible()">
                <div style="padding: 1rem">
                    <label>
                        <strong>Feedback</strong>
                        <textarea rows="4" style="box-sizing: border-box; width: 100%; margin-block-start: 0.75rem; font: inherit">Explain the space complexity.</textarea>
                    </label>
                </div>
            </section>
        </div>
    `,
})
class SubmissionReview {
    /** Stack the panes vertically or place them side by side. */
    readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
    /** Direction inherited by both panels and the handle. */
    readonly direction = input<'ltr' | 'rtl'>('ltr');
    /** Percentage points per arrow press. Shift and an arrow move ten points. */
    readonly step = input(2);
    /** Enable Enter and double-click to hide or restore feedback. */
    readonly collapsible = input(false);
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Layout/Splitter',
    component: SubmissionReview,
    args: { orientation: 'horizontal', direction: 'ltr', step: 2, collapsible: false },
    parameters: { docs: { source: { code: '' } }, layout: 'padded' },
    argTypes: {
        orientation: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
        direction: { control: 'inline-radio', options: ['ltr', 'rtl'] },
        step: { control: { type: 'number', min: 1, max: 10 } },
    },
});

/** Drag the divider or focus it and press Left or Right. Each pane keeps at least 20% of the available space. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiSplitterParts } from '@tumaet/ui-angular/splitter';

@Component({
    selector: 'app-example',
    imports: [TumAetUiSplitterParts],
    host: { 'data-tumaet': '' },
    template: \`
        <div uiResizable [step]="2" style="height: 20rem">
            <section uiResizablePanel [defaultSize]="60" [minSize]="20">
                <div style="padding: 1rem">
                    <strong>Submission</strong>
                    <p>How can you find a repeated student ID in a list?</p>
                    <blockquote>Keep a set of IDs. Stop when the next ID is already in the set.</blockquote>
                </div>
            </section>
            <div uiResizableHandle aria-label="Resize submission"></div>
            <section uiResizablePanel [minSize]="20">
                <div style="padding: 1rem">
                    <label>
                        <strong>Feedback</strong>
                        <textarea rows="4" style="box-sizing: border-box; width: 100%; margin-block-start: 0.75rem; font: inherit">Explain the space complexity.</textarea>
                    </label>
                </div>
            </section>
        </div>
    \`,
})
export class ExampleComponent {}`,
            },
        },
    },
});

Default.test('resizes from the keyboard', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const handle = canvas.getByRole('separator', { name: 'Resize submission' });
    await userEvent.tab();
    await expect(handle).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '62'));
});

/** Set `orientation="vertical"` to stack the panes. The Up and Down keys adjust their heights. */
export const Vertical = meta.story({ args: { orientation: 'vertical' } });

/** Set `collapsible` on the second pane. Enter on the divider hides the feedback and a second press restores the draft. */
export const CollapsedSecondPanel = meta.story({
    args: { collapsible: true },
});

CollapsedSecondPanel.test('restores a collapsed pane', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const handle = canvas.getByRole('separator', { name: 'Resize submission' });
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '100'));
    await expect(handle).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '60'));
    await userEvent.tab();
    await expect(canvas.getByRole('textbox', { name: 'Feedback' })).toHaveFocus();
});

/** In a right-to-left group, the submission starts on the right. Moving the divider left grows the submission. */
export const RightToLeft = meta.story({
    args: { direction: 'rtl' },
});

RightToLeft.test('follows the physical direction of the arrow in RTL', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const handle = canvas.getByRole('separator', { name: 'Resize submission' });
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '62'));
    const bounds = handle.getBoundingClientRect();
    const origin = bounds.left + bounds.width / 2;
    const pointer = { pointerId: 1, pointerType: 'mouse', isPrimary: true, clientY: bounds.top + 10, buttons: 1 };
    await fireEvent.pointerDown(handle, { ...pointer, clientX: origin });
    await fireEvent.pointerMove(handle, { ...pointer, clientX: origin - 50 });
    await waitFor(() => expect(Number(handle.getAttribute('aria-valuenow'))).toBeGreaterThan(62));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(handle).toHaveAttribute('aria-valuenow', '62'));
});

/** Nest a horizontal group inside a vertical one to adjust the file list and test output independently. */
export const Nested = meta.story({
    decorators: [moduleMetadata({ imports: [...TumAetUiSplitterParts] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `<div data-tumaet style="height: 20rem">
            <div uiResizable orientation="vertical">
                <div uiResizablePanel [defaultSize]="65" [minSize]="30">
                    <div uiResizable>
                        <section uiResizablePanel [defaultSize]="30" [minSize]="20">
                            <div style="padding: 1rem"><strong>Files</strong><p>Roster.java</p><p>RosterTest.java</p></div>
                        </section>
                        <div uiResizableHandle aria-label="Resize files"></div>
                        <section uiResizablePanel [minSize]="30">
                            <div style="padding: 1rem"><strong>Roster.java</strong><pre>return !seen.add(studentId);</pre></div>
                        </section>
                    </div>
                </div>
                <div uiResizableHandle aria-label="Resize editor"></div>
                <section uiResizablePanel [minSize]="20">
                    <div style="padding: 1rem"><strong>Test output</strong><p>Repeated student ID detected. All 4 tests passed.</p></div>
                </section>
            </div>
        </div>`,
    }),
});

Nested.test('resizes only the targeted panes', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const files = canvas.getByRole('separator', { name: 'Resize files' });
    const editor = canvas.getByRole('separator', { name: 'Resize editor' });
    await expect(getComputedStyle(files).cursor).toBe('ew-resize');
    await expect(getComputedStyle(editor).cursor).toBe('ns-resize');
    await userEvent.tab();
    await expect(files).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(files).toHaveAttribute('aria-valuenow', '31'));
    await expect(editor).toHaveAttribute('aria-valuenow', '65');
});
