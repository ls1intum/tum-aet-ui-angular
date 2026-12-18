import { Component, TemplateRef, inject, input, signal, viewChild } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiConfirmDialogComponent } from './tumaet-ui-confirm-dialog.component';
import { TumAetUiConfirmationService } from './tumaet-ui-confirmation.service';

@Component({
    selector: 'tumaet-ui-confirm-dialog-story',
    imports: [TumAetUiButtonDirective, TumAetUiConfirmDialogComponent],
    providers: [TumAetUiConfirmationService],
    template: `
        <button tumAetUiButton (click)="open()">Delete tutorial group</button>
        <tumaet-ui-confirm-dialog [key]="key()" />
        <p role="status">{{ decision() }}</p>
        <ng-template #details>
            <ul style="margin: 0; padding-inline-start: 1.25rem;">
                <li>12 registered students</li>
                <li>4 tutorial sessions</li>
            </ul>
        </ng-template>
    `,
})
class ConfirmDialogStoryComponent {
    private readonly confirmations = inject(TumAetUiConfirmationService);

    readonly key = input<string>();
    readonly withDetails = input(false);
    readonly askAgain = input(false);
    protected readonly decision = signal('');

    private readonly details = viewChild.required('details', { read: TemplateRef });

    protected open(): void {
        this.confirmations.confirm({
            key: this.key(),
            header: 'Delete tutorial group?',
            message: 'This action cannot be undone.',
            details: this.withDetails() ? this.details() : undefined,
            acceptLabel: 'Delete',
            rejectLabel: 'Cancel',
            acceptSeverity: 'danger',
            accept: () => {
                this.decision.set('Group deleted');
                if (this.askAgain()) {
                    this.confirmations.confirm({
                        header: 'Delete course?',
                        message: 'This will remove all groups.',
                        acceptLabel: 'Delete course',
                        rejectLabel: 'Keep course',
                        accept: () => this.decision.set('Course deleted'),
                    });
                }
            },
            reject: () => this.decision.set('Deletion cancelled'),
        });
    }
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Overlays/Confirm Dialog',
    component: TumAetUiConfirmDialogComponent,
    argTypes: { key: { control: 'text' } },
    decorators: [
        moduleMetadata({
            imports: [ConfirmDialogStoryComponent],
        }),
    ],
    render: (args) => ({
        props: args,
        template: '<tumaet-ui-confirm-dialog-story [key]="key" />',
    }),
});

/** Run the deletion in `accept`. Cancel, Escape and the close button all call `reject`. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, inject, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiConfirmationService, TumAetUiConfirmDialogComponent } from '@tumaet/ui-angular/confirm-dialog';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective, TumAetUiConfirmDialogComponent],
    providers: [TumAetUiConfirmationService],
    template:
        '<button type="button" tumAetUiButton (click)="open()">Delete tutorial group</button>' +
        '<tumaet-ui-confirm-dialog />' +
        '<p role="status">{{ decision() }}</p>',
})
export class ExampleComponent {
    private readonly confirmations = inject(TumAetUiConfirmationService);
    readonly decision = signal('');

    open(): void {
        this.confirmations.confirm({
            header: 'Delete tutorial group?',
            message: 'This action cannot be undone.',
            acceptLabel: 'Delete',
            rejectLabel: 'Cancel',
            acceptSeverity: 'danger',
            accept: () => this.decision.set('Group deleted'),
            reject: () => this.decision.set('Deletion cancelled'),
        });
    }
}`,
            },
        },
    },
});

Default.test('confirms the action once', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete tutorial group' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete tutorial group?' });
    await expect(dialog).toHaveAccessibleDescription('This action cannot be undone.');
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus());
    const removed = waitForElementToBeRemoved(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    await removed;
    await expect(canvas.getByRole('status')).toHaveTextContent('Group deleted');
});

export const FollowUpDecision = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    render: () => ({ template: '<tumaet-ui-confirm-dialog-story [askAgain]="true" />' }),
    play: async ({ canvas, userEvent }) => {
        const launcher = canvas.getByRole('button', { name: 'Delete tutorial group' });
        await userEvent.click(launcher);
        const dialog = await screen.findByRole('alertdialog', { name: 'Delete tutorial group?' });
        await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus());
        await userEvent.tab();
        await userEvent.keyboard('{Enter}');
        const next = await screen.findByRole('alertdialog', { name: 'Delete course?' });
        await waitFor(() => expect(within(next).getByRole('button', { name: 'Keep course' })).toHaveFocus());
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(launcher).toHaveFocus());
        await expect(canvas.getByRole('status')).toHaveTextContent('Group deleted');
    },
});

/** Use `details` to show how many students and sessions are affected. Keep the warning in `message` so screen readers announce it. */
export const WithDetails = meta.story({
    render: (args) => ({ props: args, template: '<tumaet-ui-confirm-dialog-story [key]="key" [withDetails]="true" />' }),
});

WithDetails.test('cancels without acting on the details', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Delete tutorial group' }));
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete tutorial group?' });
    await expect(within(dialog).getByRole('list')).toHaveTextContent('12 registered students');
    await expect(dialog).toHaveAccessibleDescription('This action cannot be undone.');
    const removed = waitForElementToBeRemoved(dialog);
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await removed;
    await expect(canvas.getByRole('status')).toHaveTextContent('Deletion cancelled');
});

Default.test('treats Escape as cancellation', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const launcher = canvas.getByRole('button', { name: 'Delete tutorial group' });
    await userEvent.click(launcher);
    const dialog = await screen.findByRole('alertdialog', { name: 'Delete tutorial group?' });
    await waitFor(() => expect(within(dialog).getByRole('button', { name: 'Cancel' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(dialog).not.toBeInTheDocument());
    await expect(launcher).toHaveFocus();
    await expect(canvas.getByRole('status')).toHaveTextContent('Deletion cancelled');
});
