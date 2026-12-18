import { Directive } from '@angular/core';

/**
 * Offer an action such as creating the first entry when a table is empty. Mark a direct child of `tumaet-ui-table-layout`
 * with `tumAetUiTableEmptyLayoutActions`. It appears only while `empty` is true.
 */
@Directive({ selector: '[tumAetUiTableEmptyLayoutActions]' })
export class TumAetUiTableEmptyLayoutActionsDirective {}
