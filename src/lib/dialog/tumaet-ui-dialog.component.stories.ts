import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, screen, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { storyId } from '../../../.storybook/story-decorators';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiTooltipParts } from '../tooltip';
import { TumAetUiDialogParts } from './tumaet-ui-dialog.parts';
import { TumAetUiDialogComponent, type TumAetUiDialogSize } from './tumaet-ui-dialog.component';

const meta = preview.type<{ args: { cancelLabel: string; confirmLabel: string; description: string; openLabel: string } }>().meta({
    title: 'Overlays/Dialog',
    component: TumAetUiDialogComponent,
    args: {
        cancelLabel: 'Cancel',
        closable: true,
        closeOnEscape: true,
        confirmLabel: 'Enroll',
        contentPadding: 'default',
        description: 'Enroll in Advanced Software Engineering?',
        header: 'Confirm enrollment',
        hidden: fn(),
        shown: fn(),
        openLabel: 'Open confirmation',
        size: 'medium',
        visible: false,
    },
    parameters: {
        docs: { source: { code: '' } },
        controls: { include: ['header', 'description', 'openLabel', 'cancelLabel', 'confirmLabel', 'size', 'contentPadding', 'closable', 'closeOnEscape'] },
    },
    argTypes: {
        size: { control: 'inline-radio', options: ['small', 'medium', 'large', 'full'] satisfies TumAetUiDialogSize[] },
        contentPadding: { control: 'inline-radio', options: ['default', 'none'] },
        visible: { control: false },
        hidden: { control: false },
        shown: { control: false },
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonDirective, ...TumAetUiDialogParts],
        }),
    ],
    // Keep visibility on the Angular host so opening a dialog never replaces its focus return target.
    render: (args) => ({
        props: { ...args, descriptionId: storyId('enrollment-dialog-description') },
        template: `
            <button type="button" tumAetUiButton (click)="visible = true">{{ openLabel }}</button>
            <tumaet-ui-dialog
                [(visible)]="visible"
                [header]="header"
                [size]="size"
                [closable]="closable"
                [closeOnEscape]="closeOnEscape"
                [contentPadding]="contentPadding"
                [ariaDescribedBy]="descriptionId"
                (shown)="shown()"
                (hidden)="hidden()"
            >
                <p [id]="descriptionId">{{ description }}</p>
                <ng-template #footer>
                    <button type="button" tumAetUiButton severity="secondary" variant="outlined" (click)="visible = false">{{ cancelLabel }}</button>
                    <button type="button" tumAetUiButton (click)="visible = false">{{ confirmLabel }}</button>
                </ng-template>
            </tumaet-ui-dialog>
        `,
    }),
});

/** Import `TumAetUiDialogParts` to compose the SDK parts under a `data-tumaet` ancestor. The title and description are linked automatically. */
export const Default = meta.story({
    name: 'SDK parts',
    parameters: {
        controls: { include: ['header', 'description', 'openLabel', 'cancelLabel', 'confirmLabel'] },
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiDialogParts } from '@tumaet/ui-angular/dialog';

@Component({
    selector: 'app-example',
    imports: [TumAetUiDialogParts, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: \`
        <ng-container uiDialog>
            <button type="button" uiDialogTrigger tumAetUiButton>Open confirmation</button>
            <div *uiDialogBackdrop></div>
            <section *uiDialogContent>
                <header>
                    <h2 uiDialogTitle>Confirm enrollment</h2>
                    <button type="button" uiDialogClose class="tumaet-ui-dialog-close" aria-label="Close">×</button>
                </header>
                <p uiDialogDescription>Enroll in Advanced Software Engineering?</p>
                <footer>
                    <button type="button" uiDialogClose tumAetUiButton severity="secondary">Cancel</button>
                    <button type="button" uiDialogClose tumAetUiButton (action)="enrolled.set(true)">Enroll</button>
                </footer>
            </section>
        </ng-container>
        <p role="status">{{ enrolled() ? 'Enrollment selected' : '' }}</p>
    \`,
})
export class ExampleComponent {
    readonly enrolled = signal(false);
}`,
            },
        },
    },
    render: (args) => ({
        props: { ...args, enrolled: false },
        template: `
            <ng-container uiDialog>
                <button type="button" uiDialogTrigger tumAetUiButton>{{ openLabel }}</button>
                <div *uiDialogBackdrop></div>
                <section *uiDialogContent>
                    <header>
                        <h2 uiDialogTitle>{{ header }}</h2>
                        <button type="button" uiDialogClose class="tumaet-ui-dialog-close" aria-label="Close">×</button>
                    </header>
                    <p uiDialogDescription>{{ description }}</p>
                    <footer>
                        <button type="button" uiDialogClose tumAetUiButton severity="secondary">{{ cancelLabel }}</button>
                        <button type="button" uiDialogClose tumAetUiButton (action)="enrolled = true">{{ confirmLabel }}</button>
                    </footer>
                </section>
            </ng-container>
            <p role="status">{{ enrolled ? 'Enrollment selected' : '' }}</p>
        `,
    }),
});

Default.test('submits from the keyboard', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const launcher = canvas.getByRole('button', { name: 'Open confirmation' });
    await userEvent.click(launcher);
    const dialog = await screen.findByRole('dialog', { name: 'Confirm enrollment' });
    await expect(dialog).toHaveAccessibleDescription('Enroll in Advanced Software Engineering?');
    const close = within(dialog).getByRole('button', { name: 'Close' });
    await waitFor(() => expect(close).toHaveFocus());
    await userEvent.tab({ shift: true });
    const enroll = within(dialog).getByRole('button', { name: 'Enroll' });
    await expect(enroll).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await expect(launcher).toHaveFocus();
    await expect(canvas.getByRole('status')).toHaveTextContent('Enrollment selected');
});

/** Bind `[(visible)]` to open and close the dialog. Use `ariaDescribedBy` to associate the enrollment question with it. */
export const Controlled = meta.story({
    name: 'Controlled component',
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiDialogComponent } from '@tumaet/ui-angular/dialog';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective, TumAetUiDialogComponent],
    template:
        '<button type="button" tumAetUiButton (click)="visible.set(true)">Open confirmation</button>' +
        '<tumaet-ui-dialog [(visible)]="visible" header="Confirm enrollment" size="medium" [ariaDescribedBy]="descriptionId">' +
        '  <p [id]="descriptionId">Enroll in Advanced Software Engineering?</p>' +
        '  <ng-template #footer>' +
        '    <button type="button" tumAetUiButton severity="secondary" variant="outlined" (click)="visible.set(false)">Cancel</button>' +
        '    <button type="button" tumAetUiButton (click)="visible.set(false)">Enroll</button>' +
        '  </ng-template>' +
        '</tumaet-ui-dialog>',
})
export class ExampleComponent {
    readonly visible = signal(false);
    readonly descriptionId = 'enrollment-' + crypto.randomUUID();
}`,
            },
        },
    },
});

/** The header names the dialog, and the close button receives focus when it opens. */
export const Open = meta.story({
    args: {
        visible: true,
    },
    tags: ['!autodocs'],
});

Open.test('focuses the close button on opening', { tags: ['!dev', '!manifest'] }, async ({ args }) => {
    const dialog = await screen.findByRole('dialog', { name: 'Confirm enrollment' });
    await expect(dialog).toHaveAccessibleDescription('Enroll in Advanced Software Engineering?');
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus());
    await expect(args.shown).toHaveBeenCalledOnce();
});

Controlled.test('restores focus after the close button and Escape', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const launcher = canvas.getByRole('button', { name: 'Open confirmation' });
    await userEvent.click(launcher);

    const dialog = await screen.findByRole('dialog', { name: 'Confirm enrollment' });
    const dialogRemoved = waitForElementToBeRemoved(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close' }));
    await dialogRemoved;
    await expect(args.hidden).toHaveBeenCalledOnce();
    await waitFor(() => expect(launcher).toHaveFocus());

    await userEvent.keyboard('{Enter}');
    const reopened = await screen.findByRole('dialog', { name: 'Confirm enrollment' });
    await waitFor(() => expect(within(reopened).getByRole('button', { name: 'Close' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(reopened).not.toBeInTheDocument());
    await expect(args.hidden).toHaveBeenCalledTimes(2);
    await expect(launcher).toHaveFocus();
});

/** Set `closable` and `closeOnEscape` to false to require a choice between Cancel and Submit assessment. */
export const RequiredDecision = meta.story({
    tags: ['!autodocs'],
    args: {
        closable: false,
        closeOnEscape: false,
        confirmLabel: 'Submit assessment',
        description: 'Submit this assessment and release the result?',
        header: 'Submit assessment',
        openLabel: 'Review submission',
        visible: true,
    },
});

RequiredDecision.test('keeps the question open after Escape', { tags: ['!dev', '!manifest'] }, async ({ userEvent }) => {
    const dialog = await screen.findByRole('dialog', { name: 'Submit assessment' });
    const cancel = within(dialog).getByRole('button', { name: 'Cancel' });
    await waitFor(() => expect(cancel).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await expect(cancel).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
});

/** Use `contentPadding="none"` for a full-width illustration. The header and footer keep their spacing. */
export const EdgeToEdge = meta.story({
    args: { contentPadding: 'none', header: 'Course preview' },
    parameters: { controls: { include: ['header', 'size', 'contentPadding'] } },
    render: (args) => ({
        props: args,
        template: `
            <button type="button" tumAetUiButton (click)="visible = true">Open illustration</button>
            <tumaet-ui-dialog [(visible)]="visible" [header]="header" [size]="size" [contentPadding]="contentPadding">
                <div class="tumaet:bg-hover-background tumaet:p-8">Course illustration</div>
                <ng-template #footer>
                    <button tumAetUiButton severity="secondary" (click)="visible = false">Close illustration</button>
                </ng-template>
            </tumaet-ui-dialog>
        `,
    }),
});

EdgeToEdge.test('uses the full content width for the illustration', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open illustration' }));
    const dialog = await screen.findByRole('dialog', { name: 'Course preview' });
    const illustration = within(dialog).getByText('Course illustration');
    await waitFor(() => expect(illustration).toBeVisible());
    const panelBounds = dialog.getBoundingClientRect();
    const bodyBounds = illustration.getBoundingClientRect();
    await expect(Math.abs(bodyBounds.left - panelBounds.left)).toBeLessThanOrEqual(2);
    await expect(Math.abs(bodyBounds.right - panelBounds.right)).toBeLessThanOrEqual(2);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Close illustration' }));
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
});

/** Let the whole dialog scroll on a short screen. The trigger registers a shortcut and the tooltip shows the keys for this platform. */
export const ScrollingRubric = meta.story({
    name: 'Scrollable grading rubric',
    parameters: { controls: { disable: true } },
    decorators: [moduleMetadata({ imports: [...TumAetUiTooltipParts] })],
    render: () => ({
        props: { shortcut: 'alt+shift+g' },
        template: `
            <ng-container uiDialog (openChange)="$event && hint.handle.api.close()">
                <ng-container uiTooltip #hint="uiTooltip" [shortcut]="shortcut">
                    <button type="button" tumAetUiButton uiTooltipTrigger uiDialogTrigger [shortcut]="shortcut">Grading rubric</button>
                    <div *uiTooltipContent="{ sideOffset: 10 }">Review the scoring criteria <kbd uiTooltipShortcut></kbd></div>
                </ng-container>
                <div *uiDialogBackdrop></div>
                <div *uiDialogViewport>
                    <section uiDialogContent initialFocus="content">
                        <h2 uiDialogTitle>Binary search · 10 points</h2>
                        <p uiDialogDescription>Use the same criteria for every submission. Award partial credit for each correct step.</p>
                        <div>
                            <strong>Correctness · 5 points</strong>
                            <p>Find the target in a sorted array. Return the agreed sentinel when the target is missing or the array is empty.</p>
                        </div>
                        <div>
                            <strong>Complexity · 3 points</strong>
                            <p>Halve the search interval on each iteration. Explain why the number of comparisons grows logarithmically.</p>
                        </div>
                        <div>
                            <strong>Tests · 2 points</strong>
                            <p>Cover a single element, both ends of the array and a missing target between two values.</p>
                        </div>
                        <footer>
                            <button #back type="button" tumAetUiButton uiDialogClose (focus)="back.scrollIntoView({ block: 'nearest' })">
                                Back to grading
                            </button>
                        </footer>
                    </section>
                </div>
            </ng-container>
        `,
    }),
});

export const NestedHelp = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    decorators: [moduleMetadata({ imports: [...TumAetUiTooltipParts] })],
    render: () => ({
        props: { visible: false },
        template: `
            <button type="button" tumAetUiButton (click)="visible = true">Edit course</button>
            <tumaet-ui-dialog [(visible)]="visible" header="Course details">
                <label>Course title <input /></label>
                <ng-container uiTooltip>
                    <button type="button" uiTooltipTrigger tumAetUiButton>Help</button>
                    <div *uiTooltipContent="{ sideOffset: 10 }">Use the full course title.</div>
                </ng-container>
            </tumaet-ui-dialog>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        const launcher = canvas.getByRole('button', { name: 'Edit course' });
        await userEvent.click(launcher);
        const dialog = await screen.findByRole('dialog', { name: 'Course details' });
        const title = within(dialog).getByRole('textbox', { name: 'Course title' });
        await userEvent.type(title, 'Algorithms');
        await userEvent.tab();
        const tip = await screen.findByRole('tooltip', { name: 'Use the full course title.' });
        await waitFor(() => expect(tip.matches(':popover-open')).toBe(true));
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(tip).not.toBeVisible());
        await expect(title).toBeVisible();
        await expect(title).toHaveValue('Algorithms');
        await expect(within(dialog).getByRole('button', { name: 'Help' })).toHaveFocus();
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(dialog).not.toBeInTheDocument());
        await expect(launcher).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        const reopened = await screen.findByRole('dialog', { name: 'Course details' });
        await expect(within(reopened).getByRole('textbox', { name: 'Course title' })).toHaveValue('Algorithms');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(launcher).toHaveFocus());
    },
});
