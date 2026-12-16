import { ChangeDetectionStrategy, Component, inject, input, model } from '@angular/core';
import { TabContent, TabPanel, Tabs } from '@angular/aria/tabs';
import { TumAetUiTabsSelectedColor, TumAetUiTabsService, TumAetUiTabsSize, TumAetUiTabsSurface } from './tumaet-ui-tabs.service';

/**
 * Switch between views of the same area, one at a time. If your application renders the selected view itself,
 * bind `value` and omit the panels.
 *
 * Name the `tumaet-ui-tab-list` with `aria-label` and add one `tumaet-ui-tab` per view. Inside `tumaet-ui-tab-panels`,
 * give each `tumaet-ui-tab-panel` the same `value` as its tab.
 *
 * Angular Aria manages the tab list, each tab and the panel inside each `tumaet-ui-tab-panel`. Moving focus to
 * an enabled tab selects it immediately.
 */
@Component({
    selector: 'tumaet-ui-tabs',
    imports: [TabPanel, TabContent],
    template: `
        <ng-content />
        @for (key of tabsService.keysWithoutPanel(); track key) {
            <div ngTabPanel [value]="key" hidden><ng-template ngTabContent /></div>
        }
    `,
    hostDirectives: [Tabs],
    host: {
        // Lets the Angular Aria test harnesses (`@angular/aria/tabs/testing`) find the container.
        ngTabs: '',
        class: 'tumaet-ui-tabs tumaet:flex tumaet:w-full tumaet:min-w-0 tumaet:max-w-full tumaet:flex-col',
    },
    providers: [TumAetUiTabsService],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiTabsComponent {
    protected readonly tabsService = inject(TumAetUiTabsService);

    /**
     * Value of the selected tab, whose panel is shown. A value that matches no enabled tab selects the first enabled tab
     * instead, which `valueChange` then reports.
     */
    readonly value = model<number | string>();
    /** `small` tabs use the small font size and tighter padding, to fit a compact header such as the title row of a panel. */
    readonly size = input<TumAetUiTabsSize>('medium');
    /** Whether the selected tab's label is in the `accent` color or the `text` color; the indicator below marks it either way. */
    readonly selectedColor = input<TumAetUiTabsSelectedColor>('accent');
    /** The surface the tab list sits on: the `content` background or the `muted` one, which its scroll buttons blend into. */
    readonly surface = input<TumAetUiTabsSurface>('content');

    constructor() {
        this.tabsService.register(this.value, (selected) => this.value.set(selected));
        this.tabsService.registerAppearance({ size: this.size, selectedColor: this.selectedColor, surface: this.surface });
    }
}
