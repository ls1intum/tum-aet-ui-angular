import { ChangeDetectionStrategy, Component, TemplateRef, computed, contentChild, forwardRef, input, output, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { NgTemplateOutlet } from '@angular/common';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCheck, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { Select, SelectContent, SelectEmpty, SelectItem, SelectItemIndicator, SelectList, SelectTrigger } from '@ui-sdk/angular/select';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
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
    imports: [FaIconComponent, NgTemplateOutlet, TumAetUiTranslatePipe, Select, SelectTrigger, SelectContent, SelectEmpty, SelectList, SelectItem, SelectItemIndicator],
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
    protected readonly faChevronDown = faChevronDown;
    protected readonly faCheck = faCheck;
    protected readonly values = signal<unknown[]>([]);
    protected readonly items = computed(() => this.options().map((option) => ({ value: this.resolveValue(option), label: this.label(option), option })));
    protected readonly selectedOptions = computed(() => {
        const selected = new Set(this.values());
        return this.items()
            .filter((item) => selected.has(item.value))
            .map((item) => item.option);
    });
    protected readonly summary = computed(() =>
        this.selectedOptions()
            .map((option) => this.label(option))
            .join(', '),
    );

    writeValue(value: unknown): void {
        this.values.set(Array.isArray(value) ? value : []);
    }

    protected select(values: unknown[]): void {
        this.values.set(values);
        this.onChange([...values]);
        this.selectionChange.emit([...values]);
    }
}
