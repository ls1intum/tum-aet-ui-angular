import { ChangeDetectionStrategy, Component, HostAttributeToken, booleanAttribute, computed, forwardRef, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Switch, SwitchThumb } from '@ui-sdk/angular/switch';

/**
 * Turn a setting on or off when the change takes effect immediately. For an option submitted with a form,
 * prefer a checkbox.
 *
 * Bind with `ngModel` or a reactive form and listen to `changed` for user toggles. The switch has no `checked` input.
 *
 * The [SDK switch](https://ui-sdk.dev/docs/angular/components/switch) uses a button and a sliding thumb.
 * Wrap the control in a label, point a `<label for>` at `inputId`, or use `ariaLabel` or `ariaLabelledBy`.
 * Space toggles the setting. Enter submits the surrounding form.
 */
@Component({
    selector: 'tumaet-ui-toggle-switch',
    templateUrl: './tumaet-ui-toggle-switch.component.html',
    styleUrl: './tumaet-ui-toggle-switch.component.css',
    imports: [Switch, SwitchThumb],
    host: { class: 'tumaet-ui-toggle-switch', 'data-tumaet': '' },
    providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => TumAetUiToggleSwitchComponent), multi: true }],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiToggleSwitchComponent implements ControlValueAccessor {
    private readonly hostAriaLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
    private readonly hostAriaLabelledBy = inject(new HostAttributeToken('aria-labelledby'), { optional: true });

    readonly disabled = input(false, { transform: booleanAttribute });

    readonly inputId = input<string>();

    /**
     * Accessible name of the switch. A static `aria-label` attribute on the host is forwarded as well, but a bound one is not, so bind this
     * input for a name that changes, such as a translated one.
     */
    readonly ariaLabel = input<string>();

    /** Ids of the elements that name the switch. Like `ariaLabel`, it falls back to a static `aria-labelledby` attribute on the host. */
    readonly ariaLabelledBy = input<string>();

    /** Emits the new state when the user toggles the switch. A value written by the form does not emit. */
    readonly changed = output<boolean>();

    protected readonly checked = signal(false);
    private readonly cvaDisabled = signal(false);
    protected readonly effectiveDisabled = computed(() => this.disabled() || this.cvaDisabled());
    protected readonly effectiveAriaLabel = computed(() => this.ariaLabel() ?? this.hostAriaLabel);
    protected readonly effectiveAriaLabelledBy = computed(() => this.ariaLabelledBy() ?? this.hostAriaLabelledBy);

    private onChange: (value: boolean) => void = () => {};
    private onTouched: () => void = () => {};

    protected toggle(next: boolean): void {
        this.checked.set(next);
        this.onChange(next);
        this.changed.emit(next);
    }

    protected onBlur(): void {
        this.onTouched();
    }

    writeValue(value: boolean | null): void {
        this.checked.set(!!value);
    }

    registerOnChange(fn: (value: boolean) => void): void {
        this.onChange = fn;
    }

    registerOnTouched(fn: () => void): void {
        this.onTouched = fn;
    }

    setDisabledState(isDisabled: boolean): void {
        this.cvaDisabled.set(isDisabled);
    }
}
