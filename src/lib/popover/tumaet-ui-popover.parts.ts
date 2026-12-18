import { Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, PopoverShortcut, PopoverTitle, PopoverTrigger } from '@ui-sdk/angular/popover';

/** Import the [SDK popover parts](https://ui-sdk.dev/docs/angular/components/popover) together with `imports: [TumAetUiPopoverParts]`. */
export const TumAetUiPopoverParts = [Popover, PopoverTrigger, PopoverContent, PopoverArrow, PopoverTitle, PopoverDescription, PopoverClose, PopoverShortcut] as const;
