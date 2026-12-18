import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconProp } from '@fortawesome/fontawesome-svg-core';

export type TumAetUiIconFieldPosition = 'left' | 'right';

/**
 * Add a decorative Font Awesome icon inside a text field. For a search box with a clear button, choose
 * `tumaet-ui-search-field`.
 *
 * Project one `input[tumAetUiInput]` as a direct child. It fills the field and keeps the text clear of the icon.
 * Label the input itself because the icon is hidden from assistive technology.
 */
@Component({
    selector: 'tumaet-ui-icon-field',
    templateUrl: './tumaet-ui-icon-field.component.html',
    styleUrl: './tumaet-ui-icon-field.component.css',
    imports: [FaIconComponent],
    host: {
        class: 'tumaet-ui-icon-field',
        '[attr.data-position]': 'iconPosition()',
        '[attr.data-has-icon]': 'icon() ? "" : null',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiIconFieldComponent {
    readonly icon = input<IconProp>();
    /** `left` places the icon at the start of the field and `right` at its end. Both follow the text direction, so `left` is on the right in a right-to-left layout. */
    readonly iconPosition = input<TumAetUiIconFieldPosition>('left');
}
