import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab, TabsTabIcon } from '@ui-sdk/angular/tabs';

/**
 * Import `AetTabs` in a standalone component to use the [SDK Tabs parts](https://ui-sdk.dev/docs/angular/components/tabs).
 * Give each `uiTabsTab` and its `uiTabsPanel` the same unique string value. Place the group under a `data-tumaet` ancestor for AET styles.
 */
export const AetTabs = [Tabs, TabsList, TabsTab, TabsTabIcon, TabsIndicator, TabsPanel] as const;
