import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    TemplateRef,
    booleanAttribute,
    computed,
    effect,
    forwardRef,
    inject,
    input,
    numberAttribute,
    output,
    signal,
    untracked,
    viewChild,
    viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
    Combobox,
    ComboboxChip,
    ComboboxChipRemove,
    ComboboxChips,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
    type ComboboxOpenChange,
    type ComboboxQueryChange,
    type ComboboxValueChange,
} from '@ui-sdk/angular/combobox';
import { isComposing, keepFocus } from '@ui-sdk/core';
import { TUM_AET_UI_FORM_FIELD } from '../form-field/tumaet-ui-form-field.token';
import { TumAetUiIconComponent, closeIcon } from '../internal/icon';
import { optionText } from '../internal/option-control';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';

export interface TumAetUiAutoCompleteSearchEvent {
    originalEvent?: Event;
    query: string;
}

export interface TumAetUiAutoCompleteOptionEvent<T = unknown> {
    originalEvent?: Event;
    value: T;
}

/**
 * Offer suggestions while someone types, including results fetched from a server. Supply the matches in
 * `suggestions` after each `searchRequested`. Their order and filtering stay with the application.
 *
 * Use a Form Field or link a visible label to `inputId`. In a compact toolbar, `ariaLabel` can name the field instead.
 *
 * With `ngModel` or reactive forms, a single field holds the typed string, the selected item, or
 * `undefined` when cleared. With `multiple`, the form holds only the picked items as an array.
 * Editing the search text leaves that array alone. A picked suggestion stays disabled until its chip is removed.
 *
 * The [SDK Combobox](https://ui-sdk.dev/docs/angular/components/combobox) handles navigation, chips and
 * the popup. This control adds Angular forms, debounced search and preservation of free text on dismissal.
 */
@Component({
    selector: 'tumaet-ui-autocomplete',
    templateUrl: './tumaet-ui-autocomplete.component.html',
    styleUrl: './tumaet-ui-autocomplete.component.css',
    imports: [
        TumAetUiIconComponent,
        Combobox,
        ComboboxInput,
        ComboboxChips,
        ComboboxChip,
        ComboboxChipRemove,
        ComboboxContent,
        ComboboxList,
        ComboboxItem,
        ComboboxEmpty,
        TumAetUiTranslatePipe,
        NgTemplateOutlet,
    ],
    host: { class: 'tumaet-ui-autocomplete' },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiAutoCompleteComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiAutoCompleteComponent<T = unknown> implements ControlValueAccessor {
    private readonly formField = inject(TUM_AET_UI_FORM_FIELD, { optional: true });

    /** Suggestions to display as supplied. Each item needs a unique string identity. */
    readonly suggestions = input<readonly T[]>([]);
    /** Property containing the display text for object suggestions. */
    readonly optionLabel = input<string>();
    /** Boolean property marking suggestions that cannot be chosen. */
    readonly optionDisabled = input<string>();
    /**
     * Return a stable, unique string for each suggestion. Supply this for objects without a unique `value` or `id`,
     * and for mixed types whose string forms collide. The form still receives the original items.
     */
    readonly itemToValue = input<(item: T) => string>();
    /** Render rich content inside each option. Use `optionLabel` for the text shown after selection. */
    readonly optionTemplate = input<TemplateRef<{ $implicit: T }>>();
    /** Pick several items as removable chips. The form value is an array. */
    readonly multiple = input(false, { transform: booleanAttribute });
    readonly placeholder = input<string>();
    readonly disabled = input(false, { transform: booleanAttribute });
    /** Shorter queries close the list unless `completeOnFocus` is set. */
    readonly minLength = input(1, { transform: numberAttribute });
    /** Wait this many milliseconds after the last edit before requesting suggestions. */
    readonly debounceMs = input(300, { transform: numberAttribute });
    /** Request suggestions immediately on focus and for edits shorter than `minLength`. */
    readonly completeOnFocus = input(false, { transform: booleanAttribute });
    /** ID for an external label. Defaults to the enclosing form field's target, or the SDK input ID. */
    readonly inputId = input<string>();
    /** Communicate a required field to assistive technology. Validation stays with the Angular form. */
    readonly required = input(false, { transform: booleanAttribute });
    /** Native submission includes the displayed text in single mode or one key per selected chip in multiple mode. */
    readonly name = input<string>();
    /** Use when no visible label is available. A placeholder only hints at what to enter. */
    readonly ariaLabel = input<string>();
    protected readonly closeIcon = closeIcon;
    /** Action preceding the selected item's label on each remove button. Defaults to the translated "Remove". */
    readonly removeAriaLabel = input<string>();
    /** Message when there are no suggestions. An application can supply a loading message during a search. */
    readonly emptyMessage = input<string>();
    /** Additional information below the results, such as a limit on the number of matches. */
    readonly footerMessage = input<string>();

    /** Answer the query by updating `suggestions`. Cancel stale network requests in the application. */
    readonly searchRequested = output<TumAetUiAutoCompleteSearchEvent>();
    /** Emits the picked item. Typing alone never selects a suggestion. */
    readonly optionSelected = output<TumAetUiAutoCompleteOptionEvent<T>>();
    /** Emits the item removed with Backspace or a chip's remove button. */
    readonly optionRemoved = output<TumAetUiAutoCompleteOptionEvent<T>>();

    protected readonly resolvedInputId = computed(() => this.formField?.explicitControlId() ?? this.inputId() ?? this.formField?.labelTargetId());
    protected readonly describedBy = computed(() => this.formField?.describedBy());
    protected readonly isInvalid = computed(() => this.formField?.invalid() ?? false);
    private readonly disabledByForm = signal(false);
    protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());

    private readonly chipSelection = signal<{ items: T[]; fromForm: boolean }>({ items: [], fromForm: false });
    protected readonly chips = computed(() => this.chipSelection().items);
    private readonly chipElements = viewChildren<ComboboxChip, ElementRef<HTMLElement>>(ComboboxChip, { read: ElementRef });
    private readonly field = viewChild<ComboboxInput, ElementRef<HTMLInputElement>>(ComboboxInput, { read: ElementRef });
    private refreshingChip?: HTMLElement;
    private readonly selected = signal<T | null>(null);
    protected readonly selection = computed(() => (this.multiple() ? this.chips() : this.selected()));
    protected readonly query = signal('');
    protected readonly open = signal(false);
    private debounceTimer?: ReturnType<typeof setTimeout>;
    private onChange: (value: T | T[] | string | undefined) => void = () => {};
    private onTouched: () => void = () => {};

    constructor() {
        effect(() => {
            const id = this.inputId();
            if (id) {
                this.formField?.adoptControlId(id);
            }
        });
        effect(() => {
            if (this.isDisabled()) {
                this.hide();
            }
        });
        effect(() => {
            // Combobox already moves focus for Delete and Backspace. Only external writes need recovery.
            if (this.chipSelection().fromForm) {
                untracked(() => this.preserveChipFocus());
            }
        });
        inject(DestroyRef).onDestroy(() => clearTimeout(this.debounceTimer));
    }

    private preserveChipFocus(): void {
        const field = this.field()?.nativeElement;
        const active = field?.ownerDocument.activeElement;
        if (!field || !(active instanceof HTMLElement) || active === field) {
            return;
        }
        const index = this.chipElements().findIndex(({ nativeElement }) => nativeElement.contains(active));
        if (index < 0) {
            return;
        }

        // Angular can briefly detach a tracked chip. That blur and the focus we restore belong to one interaction.
        this.refreshingChip = active;
        keepFocus(() => {
            if (this.refreshingChip !== active || this.isDisabled() || !field.isConnected) {
                return undefined;
            }
            const remaining = this.chipElements();
            const neighbour = remaining[Math.max(0, index - 1)] ?? remaining.at(-1);
            return active.isConnected ? active : (neighbour?.nativeElement ?? field);
        });
        // Limit recovery to this render. Core's later retry must not undo a subsequent blur.
        queueMicrotask(() => (this.refreshingChip = undefined));
    }

    writeValue(value: T | T[] | string | null | undefined): void {
        this.hide();
        this.chipSelection.set({ items: this.multiple() && Array.isArray(value) ? value : [], fromForm: true });
        this.selected.set(this.multiple() || typeof value === 'string' || Array.isArray(value) ? null : (value ?? null));
        this.query.set(this.multiple() ? '' : this.valueLabel(value));
    }

    registerOnChange(fn: (value: T | T[] | string | undefined) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(disabled: boolean): void {
        this.disabledByForm.set(disabled);
    }

    /** Clear the field, notify the form and cancel any pending search. */
    clear(): void {
        this.writeValue(null);
        this.onChange(this.multiple() ? [] : undefined);
    }

    /** Dismiss suggestions and cancel a search that has not emitted yet. */
    hide(): void {
        clearTimeout(this.debounceTimer);
        this.open.set(false);
    }

    protected readonly valueLabel = (value: unknown): string => {
        const key = this.optionLabel();
        const label = key && value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : value;
        return optionText(label);
    };

    // Retain the focused chip and mounted rows across fresh responses. The SDK owns selection.
    protected trackItem(item: T): unknown {
        const key = this.itemToValue();
        if (key) {
            return key(item);
        }
        const option = item as { value?: unknown; id?: unknown };
        return option?.value ?? option?.id ?? item;
    }

    protected isOptionDisabled(option: T): boolean {
        const key = this.optionDisabled();
        return !!(key && option && typeof option === 'object' && (option as Record<string, unknown>)[key]);
    }

    protected onFocus(event: FocusEvent): void {
        if (this.completeOnFocus() && !this.isDisabled() && !this.refreshingChip) {
            this.search(event);
        }
    }

    protected onFocusOut(event: FocusEvent, control: HTMLElement): void {
        clearTimeout(this.debounceTimer);
        if (!event.relatedTarget && event.target === this.refreshingChip) {
            return;
        }
        if (!(event.relatedTarget instanceof Node && control.contains(event.relatedTarget))) {
            this.onTouched();
        }
    }

    protected onOpenChange(change: ComboboxOpenChange): void {
        if (!change.value) {
            this.hide();
        } else if (change.reason === 'input-change' || (!this.completeOnFocus() && this.query().length < this.minLength())) {
            // The first edit opens the list only when its debounced request is ready.
            change.cancel();
        } else if (!this.open()) {
            this.search(change.event);
        }
    }

    protected onEscape(event: Event): void {
        if (!(event instanceof KeyboardEvent) || isComposing(event)) {
            return;
        }
        if (this.open()) {
            // The SDK listens at document level. Consume the first Escape before a parent dialog sees it.
            event.stopPropagation();
        }
        this.hide();
    }

    protected onQueryChange(change: ComboboxQueryChange): void {
        if (change.reason !== 'input-change') {
            // Angular owns the visible text, including after a dismissal or form reset.
            change.cancel();
            return;
        }
        clearTimeout(this.debounceTimer);
        this.query.set(change.value);
        if (change.composing) {
            return;
        }
        if (!this.multiple()) {
            this.selected.set(null);
            this.onChange(change.value || undefined);
            // A form subscriber can reset or replace the text synchronously.
            if (this.query() !== change.value) {
                change.cancel();
                return;
            }
        }
        if (change.value.length >= this.minLength()) {
            this.debounceTimer = setTimeout(() => this.search(change.event), this.debounceMs());
        } else if (this.completeOnFocus()) {
            this.search(change.event);
        } else {
            this.hide();
        }
    }

    private search(originalEvent?: Event): void {
        clearTimeout(this.debounceTimer);
        this.open.set(true);
        this.searchRequested.emit({ originalEvent, query: this.query() });
    }

    protected onSelection(change: ComboboxValueChange<T | T[] | null>): void {
        if (change.value === null || (change.reason !== 'item-press' && change.reason !== 'remove-press')) {
            change.cancel();
            return;
        }
        const { value, event: originalEvent } = change;
        if (Array.isArray(value) && change.reason === 'remove-press') {
            const removed = this.chips().find((item, index) => !Object.is(item, value[index]));
            this.chipSelection.set({ items: value, fromForm: false });
            this.onChange(value);
            if (removed !== undefined) {
                this.optionRemoved.emit({ originalEvent, value: removed });
            }
            return;
        }
        if (Array.isArray(value)) {
            this.chipSelection.set({ items: value, fromForm: false });
            this.query.set('');
        } else {
            this.selected.set(value);
            this.query.set(this.valueLabel(value));
        }
        this.hide();
        this.onChange(value);
        this.optionSelected.emit({ originalEvent, value: Array.isArray(value) ? value[value.length - 1] : value });
    }
}
