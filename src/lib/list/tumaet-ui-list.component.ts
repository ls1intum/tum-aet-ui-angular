import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Stack settings, navigation links or label and value pairs in a bordered list. For tabular data, `tumaet-ui-table`
 * provides column headers and sorting. For custom row selection controls, supply your own table markup with
 * `table[tumAetUiTable]`.
 *
 * The list renders the `<ul>`. Project each list item directly as an `<li tumAetUiListItem>`.
 * The list supplies the outer border and rounded corners, and the rows supply the dividers.
 *
 * ```html
 * <tumaet-ui-list ariaLabel="User settings">
 *     <li tumAetUiListItem>
 *         <a tumAetUiListItemAction routerLink="account" routerLinkActive #link="routerLinkActive" [active]="link.isActive">
 *             Account information
 *         </a>
 *     </li>
 *     <li tumAetUiListItem>Joined Artemis in 2021</li>
 * </tumaet-ui-list>
 * ```
 */
@Component({
    selector: 'tumaet-ui-list',
    templateUrl: './tumaet-ui-list.component.html',
    styleUrl: './tumaet-ui-list.component.css',
    host: {
        class: 'tumaet-ui-list',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiListComponent {
    /** Accessible name for the list. Set it when the list has no visible heading beside it. */
    readonly ariaLabel = input<string>();

    /** Id of the visible heading that names the list. Prefer this over `ariaLabel` when a heading exists. */
    readonly ariaLabelledBy = input<string>();
}
