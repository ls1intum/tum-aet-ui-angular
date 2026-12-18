import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from '@angular/core';
import { TumAetUiIconComponent, spinnerIcon } from '../internal/icon';
import { TumAetUiButtonSeverity, TumAetUiButtonSize, TumAetUiButtonVariant, tumAetUiButtonClasses } from './tumaet-ui-button.variants';

/**
 * Trigger an action with a native `<button>` that supports a loading state. For a link or a button
 * that needs attributes or directives on the native element, apply `tumAetUiButton` directly to that element.
 *
 * Mark a leading icon with `tumAetUiIcon` to replace it with a spinner during loading.
 * Other content keeps its original order. Give decorative artwork `aria-hidden="true"`.
 * For an icon-only button, set `ariaLabel` to name the action on the inner button.
 */
@Component({
    selector: 'tumaet-ui-button',
    templateUrl: './tumaet-ui-button.component.html',
    styleUrl: './tumaet-ui-button.component.css',
    imports: [TumAetUiIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiButtonComponent {
    readonly severity = input<TumAetUiButtonSeverity>('primary');
    readonly size = input<TumAetUiButtonSize>('default');

    readonly variant = input<TumAetUiButtonVariant>('solid');
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Fully rounded presentation, e.g. for icon-only buttons. */
    readonly rounded = input(false, { transform: booleanAttribute });

    /** Disables the button and replaces the leading icon, or the content if there is no marked icon. Keeps the accessible name and dimensions. */
    readonly loading = input(false, { transform: booleanAttribute });
    /** `button` by default, unlike a native button, so the button submits an enclosing form only when set to `submit`. */
    readonly type = input<'button' | 'submit'>('button');
    /** Accessible name required when projected content does not label the button. */
    readonly ariaLabel = input<string | undefined>(undefined);
    readonly ariaExpanded = input<boolean | undefined>(undefined);
    readonly ariaPressed = input<boolean | undefined>(undefined);
    readonly ariaControls = input<string | undefined>(undefined);
    readonly ariaDescribedBy = input<string | undefined>(undefined);

    /** Emits the native click event. It does not fire while the button is `disabled` or `loading`. */
    readonly clicked = output<MouseEvent>();

    protected readonly spinnerIcon = spinnerIcon;
    protected readonly isDisabled = computed(() => this.disabled() || this.loading());

    protected readonly buttonClasses = computed(() => {
        const rounded = this.rounded() ? 'tumaet-ui-btn-rounded' : '';
        return `${tumAetUiButtonClasses({ severity: this.severity(), size: this.size(), variant: this.variant() })} ${rounded}`.trim();
    });

    protected onClick(event: MouseEvent): void {
        if (!(event.currentTarget as HTMLButtonElement).matches(':disabled')) {
            this.clicked.emit(event);
        }
    }
}
