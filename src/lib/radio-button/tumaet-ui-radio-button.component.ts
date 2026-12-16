import { ChangeDetectionStrategy, Component, booleanAttribute, computed, forwardRef, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface TumAetUiRadioButtonSelectEvent {
    originalEvent: MouseEvent;
    value: unknown;
}

const UNSET = Symbol('tumaet-ui-radio-unset');

/**
 * Keep mutually exclusive choices visible so users can compare them. Render one styled native radio per option
 * with a shared `name`. The component renders no label. Point a `<label for>` at each option's `inputId` or set `ariaLabel`.
 *
 * Bind every option to the same property with `[(ngModel)]`. The option whose `value` equals that property is checked.
 * Do not share a single `FormControl` across options. Selecting one will not update the others.
 *
 * In an `NgForm`, options with the same `name` share one control. Setting `[disabled]` on one disables them all,
 * and removing one removes the control from the form.
 *
 * To disable or remove individual options, set `[ngModelOptions]="{ standalone: true }"` on each option.
 * This leaves the value out of the form.
 */
@Component({
    selector: 'tumaet-ui-radio-button',
    templateUrl: './tumaet-ui-radio-button.component.html',
    styleUrl: './tumaet-ui-radio-button.component.css',
    host: { class: 'tumaet-ui-radio-button' },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiRadioButtonComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiRadioButtonComponent implements ControlValueAccessor {
    /** Value written to the containing form when this option is selected. */
    readonly value = input<unknown>();
    /** Checked state for a parent that manages the group without Angular forms. When set, it takes precedence over the form value. */
    readonly checked = input<boolean>();

    /** Native radio-group name. Radios belong together when they share a form owner and name. */
    readonly name = input<string>();

    /** ID used to associate a consumer-provided label with the native radio. */
    readonly inputId = input<string>();
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Accessible name used when no associated label is rendered. */
    readonly ariaLabel = input<string>();

    /** Emits the originating click and this option's `value` when the user selects it, even if it was selected already. A value written by the form does not emit. */
    readonly selected = output<TumAetUiRadioButtonSelectEvent>();

    private readonly cvaValue = signal<unknown>(UNSET);
    protected readonly isChecked = computed(() => this.checked() ?? (this.cvaValue() !== UNSET && this.cvaValue() === this.value()));

    private readonly cvaDisabled = signal(false);
    protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

    protected readonly boxClasses = computed(() => {
        if (this.isDisabled()) {
            return 'tumaet:bg-disabled-background tumaet:border-control-border';
        }
        if (this.isChecked()) {
            return 'tumaet:bg-primary tumaet:border-primary';
        }
        return 'tumaet:bg-control-background tumaet:border-control-border';
    });

    protected readonly iconClasses = computed(() => (this.isDisabled() ? 'tumaet:bg-disabled' : 'tumaet:bg-primary-contrast'));

    private onModelChange: (value: unknown) => void = () => {};
    private onModelTouched: () => void = () => {};

    protected onInputClick(event: MouseEvent): void {
        if (this.isDisabled()) {
            return;
        }
        this.cvaValue.set(this.value());
        this.onModelChange(this.value());
        this.onModelTouched();
        this.selected.emit({ originalEvent: event, value: this.value() });
    }

    protected onBlur(): void {
        this.onModelTouched();
    }

    writeValue(value: unknown): void {
        this.cvaValue.set(value);
    }

    registerOnChange(fn: (value: unknown) => void): void {
        this.onModelChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onModelTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.cvaDisabled.set(isDisabled);
    }
}
