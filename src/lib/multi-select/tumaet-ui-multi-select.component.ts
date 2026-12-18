import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { TumAetUiIconComponent, checkIcon, chevronDownIcon } from '../internal/icon';
import { Select, SelectContent, SelectEmpty, SelectItem, SelectItemIndicator, SelectList, SelectTrigger, type SelectValueChange } from '@ui-sdk/angular/select';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
import { requireUniqueKeys } from '../internal/option-control';
import { SelectControl } from '../select/select-control';

export type TumAetUiMultiSelectSize = 'small' | 'large';
export type TumAetUiMultiSelectVariant = 'default' | 'outlined';

/**
 * Choose several options in one field. The [SDK Select](https://ui-sdk.dev/docs/angular/components/select)
 * stays open as each choice updates the form's array of options or their `optionValue` properties.
 *
 * - `<ng-template #option let-option let-selected="selected">` replaces an option's label.
 * - `<ng-template #selectedItems let-options>` replaces the summary. Use non-interactive content
 *   inside the native trigger button. Place actions such as removing a selection outside the control.
 */
@Component({
    selector: 'tumaet-ui-multi-select',
    templateUrl: './tumaet-ui-multi-select.component.html',
    imports: [TumAetUiIconComponent, NgTemplateOutlet, TumAetUiTranslatePipe, Select, SelectTrigger, SelectContent, SelectEmpty, SelectList, SelectItem, SelectItemIndicator],
    host: { class: 'tumaet-ui-multi-select tumaet:inline-flex tumaet:max-w-full' },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiMultiSelectComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiMultiSelectComponent extends SelectControl<unknown[]> {
    readonly size = input<TumAetUiMultiSelectSize>();
    /** Match outlined primary buttons in a toolbar. */
    readonly variant = input<TumAetUiMultiSelectVariant>('default');
    /** Number of labels to display before switching to a count. Ignored with a custom summary. */
    readonly maxSelectedLabels = input(3);
    /** New array of chosen values whenever an option is toggled. */
    readonly selectionChange = output<unknown[]>();

    protected readonly optionTemplate = contentChild<TemplateRef<unknown>>('option');
    protected readonly selectedItemsTemplate = contentChild<TemplateRef<unknown>>('selectedItems');
    protected readonly chevronDownIcon = chevronDownIcon;
    protected readonly checkIcon = checkIcon;
    protected readonly values = signal<unknown[]>([]);
    protected readonly selectedOptions = computed(() => {
        const selected = new Set(this.values().map(this.itemKey));
        return this.resolvedOptions()
            .filter((item) => selected.has(item.key))
            .map((item) => item.option);
    });
    protected readonly summary = computed(() =>
        this.selectedOptions()
            .map((option) => this.label(option))
            .join(', '),
    );

    writeValue(value: unknown): void {
        const values = Array.isArray(value) ? value : [];
        requireUniqueKeys(values, this.itemKey, 'Multi Select values');
        this.values.set(values);
    }

    protected select(change: SelectValueChange<unknown[]>): void {
        const values = change.value;
        if (change.reason === 'item-press') {
            // Only the toggled value must still be present. A filter may hide other selected values.
            const previous = this.values();
            const toggled = values.length > previous.length ? values.at(-1) : previous.find((value, index) => !Object.is(value, values[index]));
            if (!this.resolvedOptions().some((item) => Object.is(item.value, toggled))) {
                change.cancel();
                return;
            }
        }
        this.values.set(values);
        this.onChange([...values]);
        this.selectionChange.emit([...values]);
    }
}
