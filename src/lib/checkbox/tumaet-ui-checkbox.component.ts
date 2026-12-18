import { ChangeDetectionStrategy, Component, booleanAttribute, computed, forwardRef, input, model, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { TumAetUiIconComponent, checkIcon, minusIcon } from '../internal/icon';

export interface TumAetUiCheckboxChangeEvent {
    originalEvent: Event;
    checked: boolean;
}

/**
 * Let users check an option independently of the others. For mutually exclusive choices, group radio buttons instead.
 *
 * Bind the native checkbox with `[(checked)]`, `ngModel` or a reactive form. Wrap it in a label,
 * point a `<label for>` at `inputId`, or set `ariaLabel`. A named checkbox submits "on" when checked.
 */
@Component({
    selector: 'tumaet-ui-checkbox',
    templateUrl: './tumaet-ui-checkbox.component.html',
    styleUrl: './tumaet-ui-checkbox.component.css',
    imports: [TumAetUiIconComponent],
    host: { class: 'tumaet-ui-checkbox' },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiCheckboxComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiCheckboxComponent implements ControlValueAccessor {
    readonly disabled = input(false, { transform: booleanAttribute });

    readonly inputId = input<string>();

    /** Native form field name. */
    readonly name = input<string>();

    readonly ariaLabel = input<string>();

    /** Id of the element that describes the checkbox, e.g. a hint below it. Read out by screen readers, also while the checkbox is disabled. */
    readonly ariaDescribedBy = input<string>();

    readonly checked = model(false);

    /**
     * Renders the partial-selection dash instead of the tick, for a select-all control whose rows are only
     * partly selected. Screen readers announce mixed. The parent owns this state independently of the boolean value.
     */
    readonly indeterminate = input(false, { transform: booleanAttribute });

    /** Emits the new state and the native change event when the user toggles the checkbox. A value set through `checked` or a form does not emit. */
    readonly changed = output<TumAetUiCheckboxChangeEvent>();

    protected readonly checkIcon = checkIcon;
    protected readonly minusIcon = minusIcon;

    private readonly cvaDisabled = signal(false);
    protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

    private onModelChange: (value: boolean) => void = () => {};
    private onModelTouched: () => void = () => {};

    protected onInputChange(event: Event): void {
        const input = event.currentTarget as HTMLInputElement;
        if (input.matches(':disabled')) {
            return;
        }
        const newChecked = input.checked;
        // Activation clears the native mixed state even when the parent keeps it set.
        input.indeterminate = this.indeterminate();
        this.checked.set(newChecked);
        this.onModelChange(newChecked);
        this.changed.emit({ originalEvent: event, checked: newChecked });
        // A synchronous form rollback can leave Angular's binding unchanged while the browser already toggled the input.
        if (input.checked !== this.checked()) {
            input.checked = this.checked();
        }
    }

    protected onBlur(): void {
        this.onModelTouched();
    }

    writeValue(value: boolean): void {
        this.checked.set(!!value);
    }

    registerOnChange(fn: (value: boolean) => void): void {
        this.onModelChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onModelTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.cvaDisabled.set(isDisabled);
    }
}
