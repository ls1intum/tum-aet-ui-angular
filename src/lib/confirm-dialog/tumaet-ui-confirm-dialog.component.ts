import { ChangeDetectionStrategy, Component, computed, inject, input, linkedSignal } from '@angular/core';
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
import { TumAetUiIconComponent, closeIcon } from '../internal/icon';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
import { type TumAetUiConfirmationRequest, TumAetUiConfirmationService } from './tumaet-ui-confirmation.service';

type Question = TumAetUiConfirmationRequest | undefined;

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
        TumAetUiIconComponent,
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
    // Keep the outgoing question mounted until the SDK finishes closing. A follow-up gets its own open and initial focus.
    protected readonly displayed = linkedSignal<Question, Question>({
        source: this.request,
        computation: (next, previous) => previous?.value ?? next,
    });
    protected readonly closeIcon = closeIcon;

    protected decide(change: AlertDialogOpenChange): void {
        if (change.value) {
            return;
        }
        const request = this.displayed();
        // A press on the previous question must never answer its replacement before it has rendered.
        if (!request || request !== this.request()) {
            change.cancel();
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
