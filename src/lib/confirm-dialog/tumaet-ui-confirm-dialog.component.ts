import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import {
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    type AlertDialogOpenChange,
    AlertDialogTitle,
} from '@ui-sdk/angular/alert-dialog';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
import { TumAetUiConfirmationService } from './tumaet-ui-confirmation.service';

/**
 * Ask for an explicit decision before a consequential action. The
 * [SDK Alert Dialog](https://ui-sdk.dev/docs/angular/components/alert-dialog) starts on Cancel
 * and ignores outside presses. Escape and the close button cancel the request.
 *
 * Provide `TumAetUiConfirmationService` on the component or route that renders this dialog.
 * Call `confirm()` with the labels, message and callbacks for the decision.
 */
@Component({
    selector: 'tumaet-ui-confirm-dialog',
    templateUrl: './tumaet-ui-confirm-dialog.component.html',
    imports: [
        AlertDialog,
        AlertDialogBackdrop,
        AlertDialogContent,
        AlertDialogTitle,
        AlertDialogDescription,
        AlertDialogClose,
        NgTemplateOutlet,
        TumAetUiButtonDirective,
        FaIconComponent,
        TumAetUiTranslatePipe,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-tumaet': '' },
})
export class TumAetUiConfirmDialogComponent {
    private readonly confirmationService = inject(TumAetUiConfirmationService);

    /** Handles requests with the same key. Omit to handle unkeyed requests. */
    readonly key = input<string>();

    protected readonly request = computed(() => this.confirmationService.request(this.key()));
    protected readonly faXmark = faXmark;

    protected decide(change: AlertDialogOpenChange): void {
        const request = this.request();
        if (change.value || !request) {
            return;
        }
        // A callback may immediately ask a second question on this key.
        this.confirmationService.close(this.key());
        if (change.returnValue === 'accept') {
            request.accept();
        } else {
            request.reject?.();
        }
    }
}
