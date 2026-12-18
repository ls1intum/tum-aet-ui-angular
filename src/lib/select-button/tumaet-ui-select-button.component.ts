import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, TemplateRef, booleanAttribute, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@ui-sdk/angular/segmented-control';
import { Toggle, ToggleGroup } from '@ui-sdk/angular/toggle';
import { createOptionKey, optionText, requireUniqueKeys } from '../internal/option-control';

export type TumAetUiSelectButtonOption = unknown;

export type TumAetUiSelectButtonSize = 'small' | 'large';

interface NormalizedOption {
    readonly raw: TumAetUiSelectButtonOption;

    readonly value: unknown;

    readonly label: string;

    readonly key: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object';
}

/**
 * Choose a reporting interval or view from a short row of options. Name the group with `aria-labelledby` or `aria-label`.
 * Bind the selected value with `ngModel` or a reactive form. Use distinct values. Objects are compared by identity.
 *
 * With `[allowEmpty]="false"`, the [SDK segmented control](https://ui-sdk.dev/docs/angular/components/segmented-control)
 * acts as a radio group. Arrow keys move the selection. Supply an initial value to start with a choice.
 *
 * By default the [SDK toggle group](https://ui-sdk.dev/docs/angular/components/toggle) lets users clear the choice.
 * Arrow keys move focus. Space or Enter toggles the focused button. Both groups take one Tab stop.
 */
@Component({
    selector: 'tumaet-ui-select-button',
    templateUrl: './tumaet-ui-select-button.component.html',
    styleUrls: ['./tumaet-ui-select-button.component.css', './parts.css'],
    imports: [NgTemplateOutlet, SegmentedControl, SegmentedControlIndicator, SegmentedControlItem, Toggle, ToggleGroup],
    host: {
        class: 'tumaet-ui-select-button',
        '[attr.data-size]': 'size()',
        '(focusout)': 'onFocusOut($event)',
    },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiSelectButtonComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiSelectButtonComponent implements ControlValueAccessor {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    /** Duplicate values are rejected. Options without a value, or without a label or item template, are omitted. */
    readonly options = input<readonly TumAetUiSelectButtonOption[]>([]);

    /** Object property used as the visible option label. */
    readonly optionLabel = input<string>();

    /** Property written to the form. Use a stable primitive to match refreshed options or omit it to write the option itself. */
    readonly optionValue = input<string>();
    readonly size = input<TumAetUiSelectButtonSize>();

    /** Allows the selected option to be toggled back to `undefined`. */
    readonly allowEmpty = input(true, { transform: booleanAttribute });
    /** Prevents changes. Disabled toggle buttons remain reachable with the arrow keys. Disabled radios leave the tab order. */
    readonly disabled = input(false, { transform: booleanAttribute });

    /**
     * Optional presentation template; the option remains its implicit context value. The template's content names the option's button,
     * so give an icon or an abbreviation a text alternative.
     */
    readonly itemTemplate = input<TemplateRef<{ $implicit: TumAetUiSelectButtonOption }>>();

    /** Emits the value the user selects, or `undefined` when the user clears the selection; a value that the form writes emits nothing. */
    readonly changed = output<unknown>();

    protected readonly groupName = signal(this.readGroupName());

    private readonly value = signal<unknown>(undefined);
    private readonly cvaDisabled = signal(false);
    protected readonly effectiveDisabled = computed(() => this.disabled() || this.cvaDisabled());

    private onChange: (value: unknown) => void = () => {};
    private onTouched: () => void = () => {};

    private readonly itemKey = createOptionKey();
    protected readonly normalizedOptions = computed<NormalizedOption[]>(() => {
        const labelKey = this.optionLabel();
        const valueKey = this.optionValue();
        const items = this.options().flatMap((raw) => {
            const record = isRecord(raw) ? raw : undefined;
            if ((labelKey !== undefined || valueKey !== undefined) && !record) {
                return [];
            }
            const value = valueKey !== undefined ? record![valueKey] : raw;
            const label = optionText(labelKey !== undefined ? record![labelKey] : raw);
            return value == null || (!label.trim() && !this.itemTemplate()) ? [] : [{ raw, value, label, key: this.itemKey(value) }];
        });
        requireUniqueKeys(items, (item) => item.key, 'Select Button options');
        return items;
    });

    protected readonly selectedKey = computed(() => this.normalizedOptions().find((option) => Object.is(option.value, this.value()))?.key ?? null);
    protected readonly pressedKeys = computed(() => {
        const key = this.selectedKey();
        return key === null ? [] : [key];
    });

    // Attribute bindings on the host can change without running change detection in this OnPush view.
    constructor() {
        const observer = new MutationObserver(() => this.groupName.set(this.readGroupName()));
        observer.observe(this.host, { attributeFilter: ['aria-label', 'aria-labelledby'] });
        inject(DestroyRef).onDestroy(() => observer.disconnect());
    }

    private readGroupName() {
        return { label: this.host.getAttribute('aria-label'), labelledBy: this.host.getAttribute('aria-labelledby') };
    }

    protected select(key: string | null | undefined): void {
        const option = this.normalizedOptions().find((option) => option.key === key);
        if (key != null && !option) {
            return;
        }
        const next = option?.value;
        this.value.set(next);
        this.onChange(next);
        this.changed.emit(next);
    }

    protected onFocusOut(event: FocusEvent): void {
        if (!(event.relatedTarget instanceof Node && this.host.contains(event.relatedTarget))) {
            this.onTouched();
        }
    }

    writeValue(value: unknown): void {
        this.value.set(value ?? undefined);
    }

    registerOnChange(fn: (value: unknown) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.cvaDisabled.set(isDisabled);
    }
}
