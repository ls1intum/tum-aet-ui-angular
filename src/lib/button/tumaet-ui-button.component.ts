import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, output } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiButtonSeverity, TumAetUiButtonSize, TumAetUiButtonVariant, tumAetUiButtonClasses } from './tumaet-ui-button.variants';

/**
 * Trigger an action with a native `<button>` that supports a leading icon and a loading state. For a link or a button
 * that needs attributes or directives on the native element, apply `tumAetUiButton` directly to that element.
 *
 * Project the label between the tags and choose the `severity`, `variant` and `size`. The host wraps the button,
 * so pass ARIA state through the `aria*` inputs to reach the button itself.
 */
@Component({
    selector: 'tumaet-ui-button',
    templateUrl: './tumaet-ui-button.component.html',
    styleUrl: './tumaet-ui-button.component.css',
    imports: [FaIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiButtonComponent {
    readonly severity = input<TumAetUiButtonSeverity>('primary');
    readonly size = input<TumAetUiButtonSize>('default');

    readonly variant = input<TumAetUiButtonVariant>('solid');
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Fully rounded presentation, e.g. for icon-only buttons. */
    readonly rounded = input(false, { transform: booleanAttribute });

    /** Replaces the icon with a spinner and disables the button. */
    readonly loading = input(false, { transform: booleanAttribute });
    /** Icon shown before the projected content, or alone in an icon-only button, which then needs `ariaLabel`. */
    readonly icon = input<IconProp | undefined>(undefined);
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

    protected readonly faSpinner = faSpinner;
    protected readonly isDisabled = computed(() => this.disabled() || this.loading());

    protected readonly buttonClasses = computed(() => {
        const rounded = this.rounded() ? 'tumaet-ui-btn-rounded' : '';
        return `${tumAetUiButtonClasses({ severity: this.severity(), size: this.size(), variant: this.variant() })} ${rounded}`.trim();
    });

    protected onClick(event: MouseEvent): void {
        this.clicked.emit(event);
    }
}
