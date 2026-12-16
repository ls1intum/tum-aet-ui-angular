import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Group `tumaet-ui-tab-panel` elements below the tab list in `tumaet-ui-tabs`. The container adds shared padding.
 * Omit it when your application renders the selected view itself.
 */
@Component({
    selector: 'tumaet-ui-tab-panels',
    template: '<ng-content />',
    styleUrl: './tumaet-ui-tab-panels.component.css',
    host: {
        class: 'tumaet-ui-tab-panels',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiTabPanelsComponent {}
