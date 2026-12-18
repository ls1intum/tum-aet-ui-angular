import { Directive, computed, effect, inject, input, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { createSelectController } from '@ui-sdk/angular/select';
import { TUM_AET_UI_FORM_FIELD } from '../form-field/tumaet-ui-form-field.token';
import { OptionControl } from '../internal/option-control';

/** Shared Angular forms and field wiring. The SDK owns the popup and selection interaction. */
@Directive()
export abstract class SelectControl<Value> extends OptionControl implements ControlValueAccessor {
    private readonly field = inject(TUM_AET_UI_FORM_FIELD, { optional: true });

    /** Id of the trigger for a label. An explicit control id on the enclosing field takes precedence. */
    readonly inputId = input<string>();
    readonly name = input<string>();
    /** Names the trigger and popup when there is no visible label. */
    readonly ariaLabel = input<string>();
    /** Text shown when there are no options. */
    readonly emptyMessage = input<string>();

    private readonly disabledByForm = signal(false);
    protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
    protected readonly resolvedInputId = computed(() => this.field?.explicitControlId() ?? this.inputId() ?? this.field?.labelTargetId());
    protected readonly describedBy = computed(() => this.field?.describedBy());
    protected readonly isInvalid = computed(() => this.field?.invalid() ?? false);

    protected readonly controller = createSelectController<unknown, boolean>();
    protected onChange: (value: Value) => void = () => {};
    protected onTouched: () => void = () => {};

    constructor() {
        super();
        effect(() => {
            if (this.isDisabled()) {
                this.controller.close();
            }
        });
        effect(() => {
            const id = this.inputId();
            if (id) {
                this.field?.adoptControlId(id);
            }
        });
    }

    abstract writeValue(value: unknown): void;

    registerOnChange(fn: (value: Value) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(disabled: boolean): void {
        this.disabledByForm.set(disabled);
    }

    // SDK keys must be strings. Keep the actual values in the form, including object references
    // and primitives with identical text (e.g. 1 and '1'). Keys must survive filtering and reorder.
    private readonly references = new WeakMap<object, string>();
    private nextReference = 0;
    protected readonly itemKey = (value: unknown): string => {
        if (typeof value === 'object' && value !== null) {
            let key = this.references.get(value);
            if (!key) {
                key = `object:${this.nextReference++}`;
                this.references.set(value, key);
            }
            return key;
        }
        return `${typeof value}:${String(value)}`;
    };
}
