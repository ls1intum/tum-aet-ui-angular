import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { TumAetUiDialogComponent } from '../dialog/tumaet-ui-dialog.component';
import { TumAetUiButtonComponent } from '../button/tumaet-ui-button.component';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { TumAetUiConfirmationService } from './tumaet-ui-confirmation.service';

let nextConfirmDialogId = 0;

/**
 * Ask users to confirm or cancel a single action in a modal `alertdialog`. For a task that needs custom actions,
 * choose `tumaet-ui-dialog`.
 *
 * The dialog handles requests from the nearest `TumAetUiConfirmationService`. The service has no root provider,
 * so add it to the `providers` of the component or route that renders the dialog.
 *
 * Call `confirm()` with a `TumAetUiConfirmationRequest`. The confirm button accepts the request. Escape, the close
 * button and the cancel button all cancel it.
 */
@Component({
    selector: 'tumaet-ui-confirm-dialog',
    templateUrl: './tumaet-ui-confirm-dialog.component.html',
    imports: [NgTemplateOutlet, TumAetUiDialogComponent, TumAetUiButtonComponent, FaIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiConfirmDialogComponent {
    private readonly confirmationService = inject(TumAetUiConfirmationService);

    /** Shows only the requests with the same `key`, so several dialogs can share one service. Without it, the dialog shows requests without a key. */
    readonly key = input<string>();

    protected readonly messageId = `tumaet-ui-confirm-dialog-message-${nextConfirmDialogId++}`;

    protected readonly request = computed(() => this.confirmationService.request(this.key()));

    protected readonly visible = computed(() => this.request() !== undefined);

    protected accept(): void {
        const request = this.request();
        // Clear before running the callback's side effects so the dialog is already closing.
        this.confirmationService.close(this.key());
        request?.accept();
    }

    protected reject(): void {
        const request = this.request();
        this.confirmationService.close(this.key());
        request?.reject?.();
    }

    protected onDialogHide(): void {
        const request = this.request();
        if (request) {
            this.confirmationService.close(this.key());
            request.reject?.();
        }
    }
}
