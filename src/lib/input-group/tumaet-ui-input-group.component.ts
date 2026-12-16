import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Show a currency symbol, unit or other fixed text beside a field within a shared border. Include any essential
 * unit in the label too, since the addon does not name the field.
 *
 * Place the field and its `tumaet-ui-input-group-addon` elements directly inside the group. Supported fields are
 * `input[tumAetUiInput]`, `tumaet-ui-input-number` and `tumaet-ui-date-picker`.
 */
@Component({
    selector: 'tumaet-ui-input-group',
    template: '<ng-content />',
    styleUrl: './tumaet-ui-input-group.component.css',
    host: {
        class: 'tumaet-ui-input-group',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiInputGroupComponent {}
