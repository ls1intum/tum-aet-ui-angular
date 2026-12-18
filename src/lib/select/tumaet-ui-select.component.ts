import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, TemplateRef, booleanAttribute, computed, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { TumAetUiIconComponent, checkIcon, chevronDownIcon, closeIcon } from '../internal/icon';
import {
    type ListFilter,
    Select,
    SelectClear,
    SelectContent,
    SelectEmpty,
    SelectInput,
    SelectItem,
    SelectItemIndicator,
    SelectList,
    SelectTrigger,
    SelectValue,
    type SelectValueChange,
} from '@ui-sdk/angular/select';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
import { optionText } from '../internal/option-control';
import { SelectControl } from './select-control';

export type TumAetUiSelectSize = 'small' | 'large';

/**
 * Choose one option with an Angular form. The form receives the option itself or its `optionValue` property.
 * Enable `filter` for a searchable list. With the list closed, typing selects a matching label directly.
 *
 * For custom markup, import `TumAetUiSelectParts` and compose the [SDK Select parts](https://ui-sdk.dev/docs/angular/components/select).
 */
@Component({
    selector: 'tumaet-ui-select',
    templateUrl: './tumaet-ui-select.component.html',
    imports: [
        TumAetUiIconComponent,
        NgTemplateOutlet,
        TumAetUiTranslatePipe,
        Select,
        SelectTrigger,
        SelectValue,
        SelectClear,
        SelectContent,
        SelectList,
        SelectInput,
        SelectEmpty,
        SelectItem,
        SelectItemIndicator,
    ],
    host: { class: 'tumaet-ui-select tumaet:relative tumaet:inline-flex tumaet:max-w-full' },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiSelectComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiSelectComponent extends SelectControl<unknown> {
    /** Truncate long labels at the trigger width. Turn off to let the popup expand and labels wrap. */
    readonly matchTriggerWidth = input(true, { transform: booleanAttribute });
    /** Show a button that clears the selection and writes `undefined`. */
    readonly showClear = input(false, { transform: booleanAttribute });
    /** Decorative template before the label in the list and trigger. The implicit context is the original option. */
    readonly optionIcon = input<TemplateRef<{ $implicit: unknown }>>();
    /** Add a search field above the options. */
    readonly filter = input(false, { transform: booleanAttribute });
    /** Emit the trimmed search text on each committed edit and an empty string when the SDK clears the query on close. */
    readonly filterTextChange = output<string>();
    /** Comma-separated object properties to search instead of the visible label. */
    readonly filterBy = input<string>();
    readonly filterPlaceholder = input<string>();
    /** Object property marking options that cannot be chosen. */
    readonly optionDisabled = input<string>();
    readonly size = input<TumAetUiSelectSize>();
    /** Accessible name of the clear button. Defaults to the translated "Clear selection". */
    readonly clearAriaLabel = input<string>();
    /** Accessible name of the search field. Defaults to the translated "Filter options". */
    readonly filterAriaLabel = input<string>();
    /** New form value after user selection, or `undefined` when cleared. */
    readonly selectionChange = output<unknown>();

    protected readonly chevronDownIcon = chevronDownIcon;
    protected readonly checkIcon = checkIcon;
    protected readonly closeIcon = closeIcon;
    protected readonly value = signal<unknown>(null);
    private readonly searchKeys = computed(() =>
        this.filterBy()
            ?.split(',')
            .map((key) => key.trim())
            .filter(Boolean),
    );
    protected readonly items = computed(() => {
        const disabled = this.optionDisabled();
        const keys = this.searchKeys();
        return this.resolvedOptions().map(({ value, key, label, option }) => {
            const fields = option !== null && typeof option === 'object' ? (option as Record<string, unknown>) : undefined;
            return {
                value: key,
                formValue: value,
                dataValue: typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? String(value) : null,
                label,
                disabled: !!(disabled && fields?.[disabled]),
                option,
                keywords: fields && keys?.length ? keys.map((key) => optionText(fields[key])) : undefined,
            };
        });
    });
    protected readonly match = computed<ListFilter<unknown>>(() =>
        this.searchKeys()?.length
            ? (item, query) => (item.keywords ?? [item.label]).some((text) => text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))
            : 'contains',
    );
    protected readonly selected = computed(() => this.items().find((item) => Object.is(item.formValue, this.value())));

    writeValue(value: unknown): void {
        this.value.set(value ?? null);
    }

    protected select(change: SelectValueChange<string | null>): void {
        const key = change.value;
        const match = this.items().find((item) => item.value === key);
        if (key !== null && (!match || match.disabled)) {
            change.cancel();
            return;
        }
        const value = match?.formValue;
        this.writeValue(value);
        this.onChange(value);
        this.selectionChange.emit(value);
        if (key === null) {
            this.onTouched();
        }
    }
}
