import { ChangeDetectionStrategy, Component } from '@angular/core';

/**
 * Divide entries in a {@link TumAetUiMenuComponent} with a line. For a visible label, choose `tumaet-ui-menu-group`.
 *
 * Screen readers announce the separator. Arrow keys, Home, End and typeahead skip it.
 *
 * ```html
 * <tumaet-ui-menu>
 *     <button tumAetUiMenuItem>Settings</button>
 *     <tumaet-ui-menu-separator />
 *     <button tumAetUiMenuItem>Sign out</button>
 * </tumaet-ui-menu>
 * ```
 */
@Component({
    selector: 'tumaet-ui-menu-separator',
    template: '',
    host: {
        role: 'separator',
        class: 'tumaet-ui-menu-separator tumaet:my-1 tumaet:block tumaet:shrink-0 tumaet:border-0 tumaet:border-t tumaet:border-solid tumaet:border-border',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiMenuSeparatorComponent {}
