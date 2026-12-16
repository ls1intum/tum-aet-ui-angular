import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Indicate a wait of unknown length. When you can report a percentage, choose `tumaet-ui-progress-bar`.
 *
 * The host has `role="status"` and `aria-busy="true"`. Set `ariaLabel` to describe what is loading.
 * The spinner defaults to a 100px square. Set both width and height on the host to resize it.
 */
@Component({
    selector: 'tumaet-ui-progress-spinner',
    templateUrl: './tumaet-ui-progress-spinner.component.html',
    styleUrl: './tumaet-ui-progress-spinner.component.css',
    host: {
        class: 'tumaet-ui-progress-spinner',
        role: 'status',
        'aria-busy': 'true',
        '[attr.aria-label]': 'ariaLabel()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiProgressSpinnerComponent {
    readonly ariaLabel = input<string>();
}
