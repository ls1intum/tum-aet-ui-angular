import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TumAetUiIconFieldPosition = 'left' | 'right';

/**
 * Add a decorative icon inside a text field. For a search box with a clear button, choose `tumaet-ui-search-field`.
 *
 * Project an element marked with `tumAetUiIcon` and one `input[tumAetUiInput]` as direct children.
 * The input fills the field and keeps its text clear of the icon.
 * Label the input itself because the icon is hidden from assistive technology.
 */
@Component({
    selector: 'tumaet-ui-icon-field',
    templateUrl: './tumaet-ui-icon-field.component.html',
    styleUrl: './tumaet-ui-icon-field.component.css',
    host: {
        class: 'tumaet-ui-icon-field',
        '[attr.data-position]': 'iconPosition()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiIconFieldComponent {
    /** `left` places the icon at the start of the field and `right` at its end. Both follow the text direction, so `left` is on the right in a right-to-left layout. */
    readonly iconPosition = input<TumAetUiIconFieldPosition>('left');
}
