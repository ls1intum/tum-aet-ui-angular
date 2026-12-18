import { ChangeDetectionStrategy, Component, contentChildren, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import type { TumAetUiEmptyStateVariant } from './tumaet-ui-empty-state.variants';
import { TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateDocumentationDirective } from './tumaet-ui-empty-state-slot.directive';

/**
 * Explain why a view has no content or a search returned no matches. Wait until loading finishes before showing the
 * empty state.
 *
 * Mark a projected element with `tumAetUiIcon` to show a decorative icon above the heading.
 * Your application can supply actions and a documentation link. Put each action in its own
 * `<ng-template tumAetUiEmptyStateActions>` and the link in `<ng-template tumAetUiEmptyStateDocumentation>`.
 * Both slots are optional.
 */
@Component({
    selector: 'tumaet-ui-empty-state',
    templateUrl: './tumaet-ui-empty-state.component.html',
    styleUrl: './tumaet-ui-empty-state.component.css',
    imports: [NgTemplateOutlet],
    host: {
        class: 'tumaet-ui-empty-state tumaet:flex tumaet:flex-col tumaet:items-center tumaet:gap-4 tumaet:text-center',
        '[attr.data-variant]': 'variant()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiEmptyStateComponent {
    protected readonly actions = contentChildren(TumAetUiEmptyStateActionsDirective);
    protected readonly documentation = contentChildren(TumAetUiEmptyStateDocumentationDirective);

    /** Visual treatment of the decorative icon container. */
    readonly variant = input<TumAetUiEmptyStateVariant>('outlined');

    /**
     * Optional heading that describes what content is missing, rendered as an `<h2>`. Bind it as `[title]`: a static
     * `title` attribute would also stay on the host element and show as a browser tooltip.
     */
    readonly title = input<string>();

    /** Optional explanation shown below the heading. */
    readonly description = input<string>();
}
