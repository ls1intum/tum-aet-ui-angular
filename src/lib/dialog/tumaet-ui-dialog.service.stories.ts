import { ChangeDetectionStrategy, Component, inject, input, signal } from '@angular/core';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiDialogService } from './tumaet-ui-dialog.service';
import { TumAetUiDialogRef } from './tumaet-ui-dialog.types';

@Component({
    selector: 'tumaet-ui-dialog-example-content',
    template: `<p>{{ description() }}</p>
        <div class="tumaet:mt-4 tumaet:flex tumaet:justify-end tumaet:gap-2">
            <button tumAetUiButton severity="secondary" (click)="ref.dismiss()">Cancel</button>
            <button tumAetUiButton (click)="ref.close('Confirmed')">Confirm</button>
        </div>`,
    imports: [TumAetUiButtonDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
class DialogExampleContentComponent {
    protected readonly ref = inject(TumAetUiDialogRef<string>);
    readonly description = input.required<string>();
}

@Component({
    selector: 'tumaet-ui-programmatic-dialog-example',
    template: `<button tumAetUiButton (click)="open()">Open dialog</button>
        <p role="status">{{ outcome() }}</p>`,
    imports: [TumAetUiButtonDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
class ProgrammaticDialogExampleComponent {
    private readonly dialogs = inject(TumAetUiDialogService);
    protected readonly outcome = signal('');

    protected open(): void {
        const ref = this.dialogs.open<DialogExampleContentComponent, string>(DialogExampleContentComponent, {
            header: 'Confirm selection',
            size: 'small',
            inputValues: { description: 'Use this selection for the next step?' },
        });
        ref.onClose.subscribe((result) => this.outcome.set(result ?? 'Cancelled'));
    }
}

const meta = preview.meta({
    title: 'Overlays/Programmatic dialog',
    component: ProgrammaticDialogExampleComponent,
    parameters: {
        controls: { disable: true },
        docs: {
            source: { code: '' },
            description: {
                component:
                    '`TumAetUiDialogService.open(component, options)` shows a component in the same modal shell as `tumaet-ui-dialog` and returns a `TumAetUiDialogRef`. ' +
                    'The component injects that ref to close the dialog with `close(result)` or to cancel it with `dismiss()`, as Escape and the close button do. ' +
                    'The opener reads the outcome from `onClose` or from the `result` promise, which rejects on dismissal. ' +
                    'The options need a `header`, a header component in `templates`, or an `ariaLabel`, so the dialog has an accessible name.',
            },
        },
    },
});

export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, inject, input, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiDialogRef, TumAetUiDialogService } from '@tumaet/ui-angular/dialog';

@Component({
    selector: 'app-confirm-selection',
    imports: [TumAetUiButtonDirective],
    template:
        '<p>{{ description() }}</p>' +
        '<button type="button" tumAetUiButton severity="secondary" (click)="ref.dismiss()">Cancel</button>' +
        '<button type="button" tumAetUiButton (click)="confirm()">Confirm</button>',
})
class ConfirmSelectionComponent {
    readonly ref = inject(TumAetUiDialogRef<string>);
    readonly description = input.required<string>();

    confirm(): void {
        this.ref.close('Confirmed');
    }
}

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective],
    template:
        '<button type="button" tumAetUiButton (click)="open()">Open dialog</button>' +
        '<p role="status">{{ outcome() }}</p>',
})
export class ExampleComponent {
    private readonly dialogs = inject(TumAetUiDialogService);
    readonly outcome = signal('');

    open(): void {
        const ref = this.dialogs.open<ConfirmSelectionComponent, string>(ConfirmSelectionComponent, {
            header: 'Confirm selection',
            size: 'small',
            inputValues: { description: 'Use this selection for the next step?' },
        });
        ref.onClose.subscribe(result => this.outcome.set(result ?? 'Cancelled'));
    }
}`,
            },
        },
    },
    play: async ({ canvas, userEvent }) => {
        const opener = canvas.getByRole('button', { name: 'Open dialog' });
        await userEvent.click(opener);
        const dialog = await screen.findByRole('dialog', { name: 'Confirm selection' });
        await expect(within(dialog).getByText('Use this selection for the next step?')).toBeVisible();
        await userEvent.click(within(dialog).getByRole('button', { name: /^Confirm$/ }));
        await expect(canvas.getByRole('status')).toHaveTextContent('Confirmed');
        await waitFor(() => expect(opener).toHaveFocus());
        await userEvent.keyboard('{Enter}');
        const reopened = await screen.findByRole('dialog', { name: 'Confirm selection' });
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(reopened).not.toBeInTheDocument());
        await expect(canvas.getByRole('status')).toHaveTextContent('Cancelled');
        await expect(opener).toHaveFocus();
    },
});
