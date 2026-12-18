import { ChangeDetectionStrategy, Component, booleanAttribute, computed, input, numberAttribute } from '@angular/core';
import { Progress, ProgressIndicator, ProgressTrack, ProgressValue } from '@ui-sdk/angular/progress';

export type TumAetUiProgressBarSeverity = 'primary' | 'success' | 'warn' | 'danger' | 'info';
export type TumAetUiProgressBarSize = 'small' | 'default';

/**
 * Show how much of a task is complete when you know the percentage. For an indeterminate wait, choose
 * `tumaet-ui-progress-spinner`.
 *
 * Name the task with `ariaLabel`. [SDK Progress](https://ui-sdk.dev/docs/angular/components/progress) exposes
 * the percentage on a scale of 0 to 100. Projected text replaces the visible percentage beside the track
 * without changing the value announced by assistive technology.
 */
@Component({
    selector: 'tumaet-ui-progress-bar',
    templateUrl: './tumaet-ui-progress-bar.component.html',
    styleUrls: ['./tumaet-ui-progress-bar.component.css', './parts.css'],
    imports: [Progress, ProgressTrack, ProgressIndicator, ProgressValue],
    host: {
        class: 'tumaet-ui-progress-bar',
        '[attr.data-size]': 'size()',
        '[attr.data-severity]': 'severity()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiProgressBarComponent {
    /** Progress in percent. Values outside 0 to 100 are clamped. Nonfinite values count as 0. */
    readonly value = input(0, { transform: numberAttribute });

    /** Accessible name of the task, such as "Grading submissions". */
    readonly ariaLabel = input.required<string>();

    /** Shows the default label beside the track, except at 0 and in the small size. */
    readonly showValue = input(true, { transform: booleanAttribute });

    /** Use `small` for a slim rail without a visible value. */
    readonly size = input<TumAetUiProgressBarSize>('default');

    /** Semantic color of the filled track. */
    readonly severity = input<TumAetUiProgressBarSeverity>('primary');

    /** Suffix for the visible number. The accessible value remains a percentage. */
    readonly unit = input('%');

    protected readonly normalizedValue = computed(() => {
        const value = this.value();
        return Number.isFinite(value) ? Math.max(0, Math.min(100, value)) : 0;
    });

    // Keep fractional percentages intact in both the visible and announced value.
    protected readonly formatPercent = (value: number) => `${value}%`;
}
