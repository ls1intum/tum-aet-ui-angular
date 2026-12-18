import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/angular/accordion';

/**
 * Import `TumAetUiAccordionParts` in a standalone component to use the [SDK Accordion parts](https://ui-sdk.dev/docs/angular/components/accordion).
 * Give each `uiAccordionItem` a stable string value and place the group under a `data-tumaet` ancestor for AET styles.
 */
export const TumAetUiAccordionParts = [Accordion, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel] as const;
