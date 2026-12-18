import { Tabs, TabsIndicator, TabsList, TabsPanel, TabsTab, TabsTabIcon } from '@ui-sdk/angular/tabs';

/**
 * Import `TumAetUiTabsParts` in a standalone component to use the [SDK Tabs parts](https://ui-sdk.dev/docs/angular/components/tabs).
 * Give each `uiTabsTab` and its `uiTabsPanel` the same unique string value. Place the group under a `data-tumaet` ancestor for AET styles.
 */
export const TumAetUiTabsParts = [Tabs, TabsList, TabsTab, TabsTabIcon, TabsIndicator, TabsPanel] as const;
