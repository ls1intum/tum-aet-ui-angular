import { ChangeDetectionStrategy, Component, TemplateRef, afterRenderEffect, booleanAttribute, computed, contentChild, input, model, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { Dialog, DialogBackdrop, DialogClose, DialogContent, type DialogOpenChange, DialogTitle } from '@ui-sdk/angular/dialog';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faXmark } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';

export type TumAetUiDialogSize = 'small' | 'medium' | 'large' | 'full';

/**
 * Focus attention on a task in a modal dialog. Import `AetDialog` to compose the
 * [SDK Dialog parts](https://ui-sdk.dev/docs/angular/components/dialog) directly.
 *
 * Use `tumaet-ui-dialog` for a controlled shell with `[(visible)]`, a header, a scrolling body and
 * an optional `<ng-template #footer>`. A projected `<ng-template #header>` replaces the title text.
 * Supply `ariaLabel` if the dialog has no visible title. Use `TumAetUiDialogService` for dynamic components.
 * The SDK owns the dialog role. Use `tumaet-ui-confirm-dialog` or the SDK Alert Dialog parts for an urgent decision.
 */
@Component({
    selector: 'tumaet-ui-dialog',
    templateUrl: './tumaet-ui-dialog.component.html',
    imports: [Dialog, DialogBackdrop, DialogContent, DialogTitle, DialogClose, NgTemplateOutlet, FaIconComponent, TumAetUiTranslatePipe],
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'data-tumaet': '' },
})
export class TumAetUiDialogComponent {
    /** Dismissal writes `false` back to the opener. */
    readonly visible = model(false);
    /** Visible title and default accessible name. */
    readonly header = input<string>();
    /** Hide the header by setting this to false and supplying an `ariaLabel`. */
    readonly showHeader = input(true, { transform: booleanAttribute });
    /** Shows a close button in the header. Escape and backdrop dismissal are independent. */
    readonly closable = input(true, { transform: booleanAttribute });
    /** Allows Escape to close the dialog. */
    readonly closeOnEscape = input(true, { transform: booleanAttribute });
    /** Allows a press outside the dialog to close it. */
    readonly dismissableMask = input(false, { transform: booleanAttribute });
    /** Responsive dialog dimensions. Omit for a content-sized dialog. */
    readonly size = input<TumAetUiDialogSize>();
    /** Use `none` for edge-to-edge media. Header and footer keep their spacing. */
    readonly contentPadding = input<'default' | 'none'>('default');
    /** Accessible name used when no visible title is present. */
    readonly ariaLabel = input<string>();
    /** Accessible name of the close button. Defaults to the translated "Close". */
    readonly closeButtonAriaLabel = input<string>();
    /** Space-separated IDs of elements describing this dialog. */
    readonly ariaDescribedBy = input<string>();
    /** Choose `dialog` to start reading long content at the top. */
    readonly autoFocus = input<'dialog' | 'first-tabbable'>('first-tabbable');

    /** Fires when an open dialog has rendered, including on initial display. */
    readonly shown = output<void>();
    /** Fires after dismissal or a change to `visible` has closed the dialog. */
    readonly hidden = output<void>();

    protected readonly headerTemplate = contentChild('header', { read: TemplateRef });
    protected readonly footerTemplate = contentChild('footer', { read: TemplateRef });
    protected readonly faXmark = faXmark;
    protected readonly hasTitle = computed(() => this.showHeader() && !!(this.header()?.trim() || this.headerTemplate()));

    protected readonly open = computed(() => {
        if (this.visible() && !this.hasTitle() && !this.ariaLabel()?.trim()) {
            throw new Error('tumaet-ui-dialog requires a visible header, a header template, or ariaLabel');
        }
        return this.visible();
    });

    constructor() {
        // The SDK's completion event skips a dialog mounted already open.
        afterRenderEffect(() => {
            if (this.open()) {
                this.shown.emit();
            }
        });
    }

    protected beforeOpenChange(change: DialogOpenChange): void {
        if (change.reason === 'escape-key' && !this.closeOnEscape()) {
            change.cancel();
        }
    }

    close(): void {
        this.visible.set(false);
    }
}
