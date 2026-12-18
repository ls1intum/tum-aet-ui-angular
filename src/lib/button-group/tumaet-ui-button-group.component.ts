import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Group related actions into a segmented row. For a row that selects one value, choose `tumaet-ui-select-button`.
 *
 * Use `tumaet-ui-button` and native `<button tumAetUiButton>` as direct children in any order.
 * The group removes inner corners and shared borders. Keep navigation links separate.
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
