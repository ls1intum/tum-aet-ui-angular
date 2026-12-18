import { Resizable, ResizableHandle, ResizablePanel } from '@ui-sdk/angular/resizable';

/**
 * Import `TumAetUiSplitterParts` to resize adjacent panes with the SDK's `uiResizable`, `uiResizablePanel` and
 * `uiResizableHandle` directives under a `data-tumaet` ancestor. Give each handle an accessible name and its group a definite height
 * when stacking panels. Set `autoSaveId` and stable panel IDs to remember an uncontrolled layout.
 */
export const TumAetUiSplitterParts = [Resizable, ResizablePanel, ResizableHandle] as const;
