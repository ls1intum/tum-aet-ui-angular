import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Group related content on one surface. If users need to collapse the section, use `tumaet-ui-panel`.
 *
 * The optional `header` and `subheader` appear as a title and subtitle above the projected content. Project a heading
 * element if the title belongs in the document outline.
 *
 * Mark an edge-to-edge header with `tumAetUiCardHeader` and give it its own padding. It sits above the padded body.
 * A `tumAetUiCardFooter` follows the content inside the body.
 */
@Component({
    selector: 'tumaet-ui-card',
    templateUrl: './tumaet-ui-card.component.html',
    host: {
        class: 'tumaet-ui-card tumaet:flex tumaet:flex-col tumaet:rounded-xl tumaet:shadow-sm tumaet:bg-overlay-background tumaet:text-text',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiCardComponent {
    /** Title above the content. It is not a heading element; project a heading instead where the card needs a place in the document outline. */
    readonly header = input<string>();

    readonly subheader = input<string>();
}
