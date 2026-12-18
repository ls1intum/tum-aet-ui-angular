import { Directive, booleanAttribute, input } from '@angular/core';

// SDK keys must be strings. Keep the actual values in the form, including object references
// and primitives with identical text (e.g. 1 and '1'). Keys must survive filtering and reorder.
export function createOptionKey(): (value: unknown) => string {
    const references = new WeakMap<WeakKey, string>();
    let nextReference = 0;
    return (value) => {
        // Only unregistered symbols can be weak keys. Registered ones already have unique names.
        if ((typeof value === 'object' && value !== null) || typeof value === 'function' || (typeof value === 'symbol' && Symbol.keyFor(value) === undefined)) {
            let key = references.get(value);
            if (!key) {
                key = `object:${nextReference++}`;
                references.set(value, key);
            }
            return key;
        }
        return `${typeof value}:${String(value)}`;
    };
}

export function optionText(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean' ? String(value) : '';
}

/** Common option and value semantics for single-value and multi-value listbox controls. */
@Directive()
export abstract class OptionControl {
    readonly options = input<readonly unknown[]>([]);

    /** Property name used as the visible label for object options. */
    readonly optionLabel = input<string>();

    /** Property name written to the form value; omit it to write the option itself. */
    readonly optionValue = input<string>();

    readonly placeholder = input<string>();
    readonly disabled = input(false, { transform: booleanAttribute });

    /** Reports the control as required to assistive technology. Validation stays with the form control. */
    readonly required = input(false, { transform: booleanAttribute });

    protected label(option: unknown): string {
        return optionText(this.propertyValue(option, this.optionLabel()));
    }

    protected resolveValue(option: unknown): unknown {
        return this.propertyValue(option, this.optionValue());
    }

    private propertyValue(option: unknown, key: string | undefined): unknown {
        return key && option !== null && typeof option === 'object' ? (option as Record<string, unknown>)[key] : option;
    }
}
