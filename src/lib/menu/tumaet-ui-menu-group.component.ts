import { ChangeDetectionStrategy, Component, input } from '@angular/core';

let nextMenuGroupId = 0;

/**
 * Give related entries in a {@link TumAetUiMenuComponent} a visible label. Groups cannot nest.
 * A `tumaet-ui-menu-separator` divides entries without a label.
 *
 * Screen readers announce the label when focus enters the group. Arrow keys, Home, End and typeahead skip labels
 * and move between entries across groups.
 *
 * ```html
 * <tumaet-ui-menu>
 *     <button tumAetUiMenuItem>Settings</button>
 *     <tumaet-ui-menu-separator />
 *     <tumaet-ui-menu-group label="Language">
 *         <button tumAetUiMenuItem>English</button>
 *         <button tumAetUiMenuItem>Deutsch</button>
 *     </tumaet-ui-menu-group>
 * </tumaet-ui-menu>
 * ```
 *
 * To align the label with custom-sized entries, set `--tumaet-ui-menu-group-label-padding` and
 * `--tumaet-ui-menu-group-label-font-size` on the group or an ancestor.
 */
@Component({
    selector: 'tumaet-ui-menu-group',
    template: `
        <div class="tumaet-ui-menu-group-label tumaet:leading-tight tumaet:font-medium tumaet:whitespace-nowrap tumaet:text-muted" [id]="labelId">
            {{ label() }}
        </div>
        <ng-content />
    `,
    styleUrl: './tumaet-ui-menu-group.component.css',
    host: {
        role: 'group',
        class: 'tumaet-ui-menu-group tumaet:flex tumaet:flex-col',
        '[attr.aria-labelledby]': 'labelId',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiMenuGroupComponent {
    /** Text shown above the entries; it also names the group for assistive technology. */
    readonly label = input.required<string>();

    protected readonly labelId = `tumaet-ui-menu-group-label-${nextMenuGroupId++}`;
}
