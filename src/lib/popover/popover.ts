import { Popover, PopoverArrow, PopoverClose, PopoverContent, PopoverDescription, PopoverShortcut, PopoverTitle, PopoverTrigger } from '@ui-sdk/angular/popover';

/** Import the [SDK popover parts](https://ui-sdk.dev/docs/angular/components/popover) together with `imports: [AetPopover]`. */
export const AetPopover = [Popover, PopoverTrigger, PopoverContent, PopoverArrow, PopoverTitle, PopoverDescription, PopoverClose, PopoverShortcut] as const;
