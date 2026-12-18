import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { TUM_AET_UI_FORM_FIELD } from '../form-field/tumaet-ui-form-field.token';
import { TumAetUiIconComponent, closeIcon, searchIcon } from '../internal/icon';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';
import { TumAetUiInputSize } from '../input/tumaet-ui-input.variants';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';

/**
 * Bind a search term with `[(value)]` to filter a view as the user types. For a query that belongs to a form,
 * choose a native input with `tumAetUiInput`. Search Field does not implement a form control.
 *
 * A magnifier precedes the text. A clear button appears whenever the field contains a search term.
 */
@Component({
    selector: 'tumaet-ui-search-field',
    templateUrl: './tumaet-ui-search-field.component.html',
    styleUrl: './tumaet-ui-search-field.component.css',
    imports: [TumAetUiIconComponent, TumAetUiInputDirective, TumAetUiTranslatePipe],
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

    protected readonly searchIcon = searchIcon;
    protected readonly closeIcon = closeIcon;

    protected readonly accessibleNameKey = computed(() => this.ariaLabel() ?? (this.field ? undefined : this.placeholder()));

    protected onInput(event: Event, term: string): void {
        if (!(event instanceof InputEvent && event.isComposing)) {
            this.value.set(term);
        }
    }
}
