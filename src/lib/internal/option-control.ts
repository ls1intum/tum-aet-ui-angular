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
        return `${typeof value}:${Object.is(value, -0) ? '-0' : String(value)}`;
    };
}

// A duplicate overwrites the SDK's registered item, so even clicking the first row can commit the last.
export function requireUniqueKeys<T>(items: readonly T[], keyOf: (item: T) => string, source: string): void {
    const seen = new Set<string>();
    for (const item of items) {
        const key = keyOf(item);
        if (seen.has(key)) {
            throw new Error(`${source} must have unique keys. Two entries resolve to the same key.`);
        }
        seen.add(key);
    }
}

export function optionText(value: unknown): string {
    return typeof value === 'string' || typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean' ? String(value) : '';
}

/** Common option and value semantics for single-value and multi-value listbox controls. */
@Directive()
export abstract class OptionControl {
    /** Supply distinct values. Null and missing values are omitted, and duplicate values are rejected. */
    readonly options = input<readonly unknown[]>([]);

    /** Property name used as the visible label for object options. */
    readonly optionLabel = input<string>();

    /** Property written to the form. Use a stable primitive to match refreshed options or omit it to write the option itself. Object values match by reference. */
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
