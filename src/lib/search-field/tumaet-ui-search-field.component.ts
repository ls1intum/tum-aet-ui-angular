import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { Input, type InputValueChange, createInputController } from '@ui-sdk/angular/input';
import { isComposing } from '@ui-sdk/core';
import { TUM_AET_UI_FORM_FIELD } from '../form-field/tumaet-ui-form-field.token';
import { TumAetUiIconComponent, closeIcon, searchIcon } from '../internal/icon';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';
import { TumAetUiInputSize } from '../input/tumaet-ui-input.variants';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';

/**
 * Bind a search term with `[(value)]` to filter a view as the user types. For a query that belongs to a form,
 * choose a native input with `tumAetUiInput`. Search Field does not implement a form control.
 *
 * A magnifier precedes the text. Clear appears when the field is editable and contains a term. Escape clears the term first, even inside a dialog.
 */
@Component({
    selector: 'tumaet-ui-search-field',
    templateUrl: './tumaet-ui-search-field.component.html',
    styleUrl: './tumaet-ui-search-field.component.css',
    imports: [Input, TumAetUiIconComponent, TumAetUiInputDirective, TumAetUiTranslatePipe],
    host: { class: 'tumaet-ui-search-field' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiSearchFieldComponent {
    private readonly field = inject(TUM_AET_UI_FORM_FIELD, { optional: true });

    /** Two-way bindable term. Emits on each committed edit, after text composition ends. Debounce in the consumer if the term drives a request. */
    readonly value = model('');

    /** Translation key, resolved through the configured translator. */
    readonly placeholder = input('tumAetUi.searchField.placeholder');

    /** Translation key for the accessible name. Defaults to the enclosing Form Field label or, when standalone, the placeholder. */
    readonly ariaLabel = input<string | undefined>(undefined);

    readonly disabled = input(false, { transform: booleanAttribute });

    readonly size = input<TumAetUiInputSize | undefined>(undefined);

    // A projected field can be created before its dialog opens. The SDK group cannot discover
    // a disconnected input, so use the input's controller for both ways of clearing it.
    protected readonly search = createInputController();
    protected readonly searchIcon = searchIcon;
    protected readonly closeIcon = closeIcon;

    protected readonly accessibleNameKey = computed(() => this.ariaLabel() ?? (this.field ? undefined : this.placeholder()));

    protected clear(event: Event): void {
        if (event.defaultPrevented || this.disabled() || !this.value() || (event instanceof KeyboardEvent && isComposing(event))) {
            return;
        }
        event.preventDefault();
        this.search.clear({ reason: 'clear-press', event });
        this.search.focus();
    }

    protected deferComposition(change: InputValueChange): void {
        // Keep the draft in the native field. The SDK reports the committed text on compositionend.
        if (change.event instanceof InputEvent && change.event.isComposing) {
            change.cancel();
        }
    }
}
