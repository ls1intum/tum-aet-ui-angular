import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@ui-sdk/angular/accordion';

/**
 * Import `AetAccordion` in a standalone component to use the [SDK Accordion parts](https://ui-sdk.dev/docs/angular/components/accordion).
 * Give each `uiAccordionItem` a stable string value and place the group under a `data-tumaet` ancestor for AET styles.
 */
export const AetAccordion = [Accordion, AccordionItem, AccordionHeader, AccordionTrigger, AccordionPanel] as const;
