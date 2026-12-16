import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input } from '@angular/core';
import { TumAetUiButtonSeverity, TumAetUiButtonSize, TumAetUiButtonVariant, tumAetUiButtonClasses } from './tumaet-ui-button.variants';

/**
 * Apply `tumAetUiButton` to an `<a>` for a link that looks like a button, or to a native `<button>` that needs
 * other attributes or directives. Both accept the same `severity`, `variant`, `size` and `rounded` inputs as
 * `tumaet-ui-button`. Choose the component for a built-in icon or loading state.
 *
 * The directive preserves the native `type`. Inside a form, set `type="button"` on buttons that should never submit it.
 */
@Component({
    selector: 'a[tumAetUiButton], button[tumAetUiButton]',
    template: '<ng-content />',
    host: {
        '[class]': 'hostClasses()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiButtonDirective {
    readonly severity = input<TumAetUiButtonSeverity>('primary');
    readonly size = input<TumAetUiButtonSize>('default');

    readonly variant = input<TumAetUiButtonVariant>('solid');
    /** Fully rounded presentation, e.g. for icon-only native buttons and links; matches `tumaet-ui-button [rounded]`. */
    readonly rounded = input(false, { transform: booleanAttribute });

    protected readonly hostClasses = computed(() => {
        const classes = tumAetUiButtonClasses({ severity: this.severity(), size: this.size(), variant: this.variant() });
        return this.rounded() ? `${classes} tumaet-ui-btn-rounded` : classes;
    });
}
