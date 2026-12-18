import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { TumAetUiMultiSelectComponent } from './tumaet-ui-multi-select.component';
import { TumAetUiFormFieldComponent } from '../form-field/tumaet-ui-form-field.component';

interface Option {
    label: string;
    value: string;
}
const OPTIONS: Option[] = [
    { label: 'Alpha', value: 'a' },
    { label: 'Bravo', value: 'b' },
    { label: 'Charlie', value: 'c' },
    { label: 'Delta', value: 'd' },
];

describe('TumAetUiMultiSelectComponent', () => {
    let component: TumAetUiMultiSelectComponent;
    let fixture: ComponentFixture<TumAetUiMultiSelectComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [TumAetUiMultiSelectComponent] }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiMultiSelectComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('ariaLabel', 'Letters');
        fixture.componentRef.setInput('options', OPTIONS);
        fixture.componentRef.setInput('optionLabel', 'label');
        fixture.componentRef.setInput('optionValue', 'value');
        fixture.detectChanges();
    });

    afterEach(() => {
        fixture.destroy();
        vi.restoreAllMocks();
    });

    function trigger(): HTMLElement {
        return fixture.debugElement.query(By.css('[role="combobox"]')).nativeElement;
    }
    function triggerText(): string {
        return trigger().textContent?.trim() ?? '';
    }
    function openPanel(): void {
        trigger().click();
        fixture.detectChanges();
    }
    function options(): HTMLElement[] {
        return Array.from(document.querySelectorAll('[role="option"]')) as HTMLElement[];
    }
    function press(key: string): void {
        trigger().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
    }

    it('ignores Enter immediately after the highlighted option is removed', async () => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        trigger().focus();
        press('ArrowDown');
        await vi.waitFor(() => expect(trigger().getAttribute('aria-activedescendant')).toBe(options()[0].id));
        fixture.componentRef.setInput('options', OPTIONS.slice(1));
        fixture.detectChanges();
        press('Enter');
        expect(changed).not.toHaveBeenCalled();
    });

    it('rejects duplicate optionValue keys before the SDK can select the wrong row', () => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        fixture.componentRef.setInput('options', [OPTIONS[0], { ...OPTIONS[1], value: OPTIONS[0].value }]);
        expect(() => fixture.detectChanges()).toThrow(/must have unique keys/);
        expect(changed).not.toHaveBeenCalled();
    });

    it('rejects duplicate values from the form instead of toggling both at once', () => {
        expect(() => component.writeValue(['a', 'a'])).toThrow(/must have unique keys/);
    });

    it('preserves the typed selection and keyboard highlight when options are refreshed', async () => {
        const data = [
            { label: 'Number', value: 1 },
            { label: 'String', value: '1' },
        ];
        fixture.componentRef.setInput('options', data);
        component.writeValue([1]);
        const changed = vi.fn();
        component.registerOnChange(changed);
        fixture.detectChanges();
        trigger().focus();
        press('ArrowDown');
        await vi.waitFor(() => expect(trigger().getAttribute('aria-activedescendant')).toBe(options()[0].id));
        press('End');
        const string = options()[1];
        fixture.componentRef.setInput('options', [{ ...data[1] }, { ...data[0], label: 'Renamed' }]);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(triggerText()).toBe('Renamed');
        expect(options()[0]).toBe(string);
        expect(trigger().getAttribute('aria-activedescendant')).toBe(string.id);
        press('Enter');
        expect(changed).toHaveBeenCalledExactlyOnceWith([1, '1']);
    });

    it('renders the placeholder when nothing is chosen', () => {
        fixture.componentRef.setInput('placeholder', 'Pick some');
        fixture.detectChanges();
        expect(triggerText()).toBe('Pick some');
    });

    it('lists the labels of the written values in the order of the options', () => {
        component.writeValue(['c', 'a']);
        fixture.detectChanges();
        expect(triggerText()).toBe('Alpha, Charlie');
    });

    it('falls back to a count once more than maxSelectedLabels are chosen', () => {
        fixture.componentRef.setInput('maxSelectedLabels', 2);
        component.writeValue(['a', 'b', 'c']);
        fixture.detectChanges();
        expect(triggerText()).toBe('3 selected');
    });

    it('opens a multiselectable listbox with one option per entry and marks the chosen ones', () => {
        component.writeValue(['b']);
        fixture.detectChanges();
        openPanel();
        expect(document.querySelector('[role="listbox"]')?.getAttribute('aria-multiselectable')).toBe('true');
        expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false']);
        expect(trigger().getAttribute('aria-expanded')).toBe('true');
    });

    it('toggles options without closing the panel and reports every change', () => {
        const onChange = vi.fn();
        const emitted = vi.fn();
        component.registerOnChange(onChange);
        component.selectionChange.subscribe(emitted);
        openPanel();

        options()[0].click();
        fixture.detectChanges();
        options()[2].click();
        fixture.detectChanges();

        expect(onChange).toHaveBeenLastCalledWith(['a', 'c']);
        expect(emitted).toHaveBeenLastCalledWith(['a', 'c']);
        expect(trigger().getAttribute('aria-expanded')).toBe('true');
        expect(triggerText()).toBe('Alpha, Charlie');

        options()[0].click();
        fixture.detectChanges();
        expect(onChange).toHaveBeenLastCalledWith(['c']);
        expect(options()[0].getAttribute('aria-selected')).toBe('false');
    });

    it('writes the options themselves when no optionValue is given', () => {
        fixture.componentRef.setInput('optionValue', undefined);
        const onChange = vi.fn();
        component.registerOnChange(onChange);
        openPanel();
        options()[1].click();
        expect(onChange).toHaveBeenCalledWith([OPTIONS[1]]);
    });

    it('opens with ArrowDown, toggles the active option with Enter and Space, and closes with Escape', async () => {
        const onChange = vi.fn();
        component.registerOnChange(onChange);

        trigger().focus();
        press('ArrowDown');
        expect(trigger().getAttribute('aria-expanded')).toBe('true');
        await vi.waitFor(() => expect(trigger().getAttribute('aria-activedescendant')).toBe(options()[0].id));
        press('ArrowDown');
        press('Enter');
        expect(onChange).toHaveBeenLastCalledWith(['b']);
        press(' ');
        expect(onChange).toHaveBeenLastCalledWith([]);

        press('Escape');
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
    });

    it('drops a removed highlight and preserves the form selection as options shrink', async () => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        component.writeValue(['b']);
        fixture.detectChanges();
        trigger().focus();
        press('ArrowDown');
        await vi.waitFor(() => expect(trigger().getAttribute('aria-activedescendant')).toBe(options()[1].id));
        press('End');
        expect(trigger().getAttribute('aria-activedescendant')).toBe(options()[3].id);
        fixture.componentRef.setInput('options', OPTIONS.slice(0, 2));
        fixture.detectChanges();
        await vi.waitFor(() => expect([null, ...options().map((option) => option.id)]).toContain(trigger().getAttribute('aria-activedescendant')));
        expect(changed).not.toHaveBeenCalled();
        press('Home');
        press('Enter');
        expect(changed).toHaveBeenCalledExactlyOnceWith(['b', 'a']);
        expect(triggerText()).toBe('Alpha, Bravo');
    });

    it('closes without choosing when Tab is pressed', () => {
        const onChange = vi.fn();
        component.registerOnChange(onChange);
        openPanel();
        press('Tab');
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect(onChange).not.toHaveBeenCalled();
    });

    it('distinguishes numbers, strings and booleans when toggling and removes only the chosen value', () => {
        fixture.componentRef.setInput(
            'options',
            [1, '1', false, 'false'].map((value) => ({ value, label: String(value) })),
        );
        const changed = vi.fn();
        component.registerOnChange(changed);
        component.writeValue([1, '1', false]);
        fixture.detectChanges();
        openPanel();
        expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['true', 'true', 'true', 'false']);
        options()[0].click();
        fixture.detectChanges();
        expect(changed).toHaveBeenLastCalledWith(['1', false]);
        options()[3].click();
        fixture.detectChanges();
        expect(changed).toHaveBeenLastCalledWith(['1', false, 'false']);
        component.writeValue(null);
        fixture.detectChanges();
        expect(options().every((option) => option.getAttribute('aria-selected') === 'false')).toBe(true);
        expect(changed).toHaveBeenCalledTimes(2);
    });

    it('reports the control as touched when focus leaves it without the panel ever opening', () => {
        const onTouched = vi.fn();
        component.registerOnTouched(onTouched);

        trigger().dispatchEvent(new FocusEvent('blur', { bubbles: true, relatedTarget: document.body }));

        expect(onTouched).toHaveBeenCalledOnce();
    });

    it('reports touched on close after choosing, allowing forms to update on blur', () => {
        const onTouched = vi.fn();
        component.registerOnTouched(onTouched);

        openPanel();
        options()[0].click();
        fixture.detectChanges();
        expect(onTouched).not.toHaveBeenCalled();

        press('Escape');
        expect(onTouched).toHaveBeenCalledOnce();
    });

    it('closes on a form disable without reporting a user edit or reopening on enable', async () => {
        const touched = vi.fn();
        const changed = vi.fn();
        component.registerOnTouched(touched);
        component.registerOnChange(changed);
        openPanel();
        component.setDisabledState(true);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect(touched).not.toHaveBeenCalled();
        expect(changed).not.toHaveBeenCalled();
        component.setDisabledState(false);
        fixture.detectChanges();
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        openPanel();
        expect(trigger().getAttribute('aria-expanded')).toBe('true');
    });

    it('does not open when disabled', () => {
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        openPanel();
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect((trigger() as HTMLButtonElement).disabled).toBe(true);
    });

    it('shows the empty message when there are no options', () => {
        fixture.componentRef.setInput('options', []);
        fixture.componentRef.setInput('emptyMessage', 'Nothing here');
        fixture.detectChanges();
        openPanel();
        expect(options()).toHaveLength(0);
        expect(document.body.textContent).toContain('Nothing here');
    });

    it('tells assistive technology that the control is required', () => {
        fixture.componentRef.setInput('required', true);
        fixture.detectChanges();
        expect(trigger().getAttribute('aria-required')).toBe('true');
    });
});

@Component({
    imports: [TumAetUiMultiSelectComponent, ReactiveFormsModule],
    template: `
        <tumaet-ui-multi-select [options]="options" optionLabel="label" optionValue="value" [formControl]="control" ariaLabel="Letters">
            <ng-template #option let-option let-selected="selected">
                <span data-testid="custom-option" [attr.data-selected]="selected">{{ option.label }}!</span>
            </ng-template>
            <ng-template #selectedItems let-chosen>
                <span data-testid="custom-summary">{{ chosen.length }} chosen</span>
            </ng-template>
        </tumaet-ui-multi-select>
    `,
})
class TemplateHostComponent {
    readonly options = OPTIONS;
    readonly control = new FormControl<string[]>(['a', 'b']);
}

describe('TumAetUiMultiSelectComponent templates and forms', () => {
    let fixture: ComponentFixture<TemplateHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [TemplateHostComponent] }).compileComponents();
        fixture = TestBed.createComponent(TemplateHostComponent);
        fixture.detectChanges();
    });

    afterEach(() => fixture.destroy());

    function trigger(): HTMLElement {
        return fixture.debugElement.query(By.css('[role="combobox"]')).nativeElement;
    }

    it('renders the selectedItems template inside the trigger with the chosen options', () => {
        expect(trigger().querySelector('[data-testid="custom-summary"]')?.textContent?.trim()).toBe('2 chosen');
    });

    it('renders the option template with the selected state', () => {
        trigger().click();
        fixture.detectChanges();
        const rows = Array.from(document.querySelectorAll('[data-testid="custom-option"]')) as HTMLElement[];
        expect(rows.map((row) => row.textContent?.trim())).toEqual(['Alpha!', 'Bravo!', 'Charlie!', 'Delta!']);
        expect(rows.map((row) => row.getAttribute('data-selected'))).toEqual(['true', 'true', 'false', 'false']);
    });

    it('writes the chosen values to the form control and reflects control changes', () => {
        const host = fixture.componentInstance;
        trigger().click();
        fixture.detectChanges();
        (document.querySelectorAll('[role="option"]')[3] as HTMLElement).click();
        fixture.detectChanges();
        expect(host.control.value).toEqual(['a', 'b', 'd']);

        host.control.setValue(['c']);
        fixture.detectChanges();
        expect(trigger().querySelector('[data-testid="custom-summary"]')?.textContent?.trim()).toBe('1 chosen');
    });

    it('disables the control with the form control', () => {
        fixture.componentInstance.control.disable();
        fixture.detectChanges();
        trigger().click();
        fixture.detectChanges();
        expect(trigger().getAttribute('aria-expanded')).toBe('false');
        expect((trigger() as HTMLButtonElement).disabled).toBe(true);
    });
});

@Component({
    imports: [TumAetUiMultiSelectComponent, TumAetUiFormFieldComponent, ReactiveFormsModule],
    template: `
        <tumaet-ui-form-field label="Letters">
            <tumaet-ui-multi-select [options]="options" optionLabel="label" optionValue="value" [formControl]="control" [inputId]="inputId()" [ariaLabel]="ariaLabel()" />
        </tumaet-ui-form-field>
    `,
})
class FormFieldHostComponent {
    readonly options = OPTIONS;
    readonly control = new FormControl<string[]>([]);
    readonly inputId = signal<string | undefined>(undefined);
    readonly ariaLabel = signal<string | undefined>(undefined);
}

describe('TumAetUiMultiSelectComponent in a form field', () => {
    let fixture: ComponentFixture<FormFieldHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [FormFieldHostComponent] }).compileComponents();
        fixture = TestBed.createComponent(FormFieldHostComponent);
        fixture.detectChanges();
    });

    afterEach(() => fixture.destroy());

    const trigger = () => fixture.debugElement.query(By.css('[role="combobox"]')).nativeElement as HTMLElement;
    const label = () => fixture.debugElement.query(By.css('label')).nativeElement as HTMLLabelElement;

    it('names the trigger by the label of the field', () => {
        expect(label().id).toBeTruthy();
        expect((trigger() as HTMLButtonElement).labels?.[0]).toBe(label());
        expect(label().getAttribute('for')).toBe(trigger().id);
    });

    it('names the trigger by the label of the field when it has an input id of its own', () => {
        fixture.componentInstance.inputId.set('my-letters');
        fixture.detectChanges();
        expect(trigger().id).toBe('my-letters');
        expect(label().getAttribute('for')).toBe('my-letters');
        expect((trigger() as HTMLButtonElement).labels?.[0]).toBe(label());
    });

    it('prefers an explicit aria label over the label of the field', () => {
        fixture.componentInstance.ariaLabel.set('Letters');
        fixture.detectChanges();
        expect(trigger().getAttribute('aria-labelledby')).toBeNull();
        expect(trigger().getAttribute('aria-label')).toBe('Letters');
    });

    it('uses the native button as the label target', () => {
        expect(label().control).toBe(trigger());
    });
});
