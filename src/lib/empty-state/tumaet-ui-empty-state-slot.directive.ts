import { Directive, TemplateRef, inject } from '@angular/core';

/**
 * Offer a next step in a `tumaet-ui-empty-state` by marking one `<ng-template>` per action. Buttons appear side by side
 * in template order and wrap as needed.
 */
@Directive({ selector: '[tumAetUiEmptyStateActions]' })
export class TumAetUiEmptyStateActionsDirective {
    /** @internal Rendered by the empty state in its action area. */
    readonly template = inject(TemplateRef<unknown>);
}

/**
 * Place a documentation link below the actions in a `tumaet-ui-empty-state` by marking its `<ng-template>` with
 * `tumAetUiEmptyStateDocumentation`.
 */
@Directive({ selector: '[tumAetUiEmptyStateDocumentation]' })
export class TumAetUiEmptyStateDocumentationDirective {
    /** @internal Rendered by the empty state below its actions. */
    readonly template = inject(TemplateRef<unknown>);
}
