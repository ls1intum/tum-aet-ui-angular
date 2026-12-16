import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Group related actions into a segmented row. For a row that selects one value, choose `tumaet-ui-select-button`.
 *
 * The group removes inner corners and borders between buttons. Its direct children must be all `tumaet-ui-button`
 * or all native `<button tumAetUiButton>`. Links stay separate.
 *
 * Give the host an `aria-label` to name the `group`.
 */
@Component({
    selector: 'tumaet-ui-button-group',
    template: '<ng-content />',
    host: {
        role: 'group',
        class: 'tumaet-ui-button-group',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiButtonGroupComponent {}
