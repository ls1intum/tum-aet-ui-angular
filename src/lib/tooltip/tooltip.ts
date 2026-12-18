import { Tooltip, TooltipArrow, TooltipContent, TooltipShortcut, TooltipTrigger } from '@ui-sdk/angular/tooltip';

/** Import the [SDK tooltip parts](https://ui-sdk.dev/docs/angular/components/tooltip) together with `imports: [AetTooltip]`. */
export const AetTooltip = [Tooltip, TooltipTrigger, TooltipContent, TooltipArrow, TooltipShortcut] as const;
