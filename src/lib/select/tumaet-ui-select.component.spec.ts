import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { TumAetUiSelectComponent } from './tumaet-ui-select.component';

interface Option {
    label: string;
    value: string;
}
const OPTIONS: Option[] = [
    { label: 'Alpha', value: 'a' },
    { label: 'Bravo', value: 'b' },
    { label: 'Charlie', value: 'c' },
];

describe('TumAetUiSelectComponent', () => {
    let component: TumAetUiSelectComponent;
    let fixture: ComponentFixture<TumAetUiSelectComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [TumAetUiSelectComponent] }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiSelectComponent);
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

    function triggerButton(): HTMLButtonElement {
        return fixture.debugElement.query(By.css('button[aria-haspopup="listbox"]')).nativeElement;
    }
    function labelText(): string {
        return triggerButton().textContent?.trim() ?? '';
    }
    function openPanel(): void {
        triggerButton().click();
        fixture.detectChanges();
    }
    function options(): HTMLElement[] {
        return Array.from(document.querySelectorAll<HTMLElement>('[role="option"]:not([hidden])'));
    }

    function press(key: string, target: HTMLElement = triggerButton()): void {
        target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
        fixture.detectChanges();
    }

    function search(query: string): HTMLInputElement {
        const input = document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
        input.value = query;
        input.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        return input;
    }

    it('ignores Enter immediately after the highlighted option is removed', async () => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        triggerButton().focus();
        press('ArrowDown');
        await vi.waitFor(() => expect(triggerButton().getAttribute('aria-activedescendant')).toBe(options()[0].id));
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

    it('omits missing values and retains the selected typed key when labels change', () => {
        component.writeValue(false);
        fixture.componentRef.setInput('options', [{ label: 'Missing' }, { label: 'None', value: null }, { label: 'Boolean', value: false }]);
        fixture.detectChanges();
        expect(labelText()).toBe('Boolean');
        openPanel();
        expect(options()).toHaveLength(1);
        const selected = options()[0];
        fixture.componentRef.setInput('options', [
            { label: 'Text', value: 'false' },
            { label: 'Renamed', value: false },
        ]);
        fixture.detectChanges();
        expect(options()[1]).toBe(selected);
        expect(options().map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true']);
        expect(labelText()).toBe('Renamed');
    });

    it('shows the placeholder, reflects writes without emitting and responds to reset', async () => {
        const changed = vi.fn();
        component.selectionChange.subscribe(changed);
        fixture.componentRef.setInput('placeholder', 'Pick one');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(labelText()).toBe('Pick one');
        component.writeValue('b');
        fixture.detectChanges();
        expect(labelText()).toBe('Bravo');
        component.writeValue(null);
        fixture.detectChanges();
        expect(labelText()).toBe('Pick one');
        expect(changed).not.toHaveBeenCalled();
    });

    it('waits for the matching option when a saved id arrives before its label', () => {
        fixture.componentRef.setInput('placeholder', 'Pick one');
        component.writeValue(12);
        fixture.detectChanges();
        expect(labelText()).toBe('Pick one');
        fixture.componentRef.setInput('options', [{ value: 12, label: 'New course' }]);
        fixture.detectChanges();
        expect(labelText()).toBe('New course');
        openPanel();
        expect(options()[0].getAttribute('data-value')).toBe('12');
        expect(options()[0].getAttribute('aria-selected')).toBe('true');
    });

    it('reports a choice once through the CVA and the output, then closes the list', () => {
        const change = vi.fn();
        const emitted = vi.fn();
        component.registerOnChange(change);
        component.selectionChange.subscribe(emitted);
        openPanel();
        options()[1].click();
        fixture.detectChanges();
        expect(change).toHaveBeenCalledExactlyOnceWith('b');
        expect(emitted).toHaveBeenCalledExactlyOnceWith('b');
        expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
        expect(labelText()).toBe('Bravo');
        openPanel();
        expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
        options()[1].click();
        expect(change).toHaveBeenCalledOnce();
        expect(emitted).toHaveBeenCalledOnce();
    });

    it.each([1, '1', false, 'false', 0, ''])('keeps the type of %j across selection', (value) => {
        const values = [1, '1', false, 'false', 0, ''];
        fixture.componentRef.setInput(
            'options',
            values.map((value, i) => ({ label: 'Option ' + i, value })),
        );
        const changed = vi.fn();
        component.registerOnChange(changed);
        fixture.detectChanges();
        openPanel();
        const index = values.indexOf(value);
        options()[index].click();
        fixture.detectChanges();
        expect(changed).toHaveBeenCalledExactlyOnceWith(value);
        expect(labelText()).toBe('Option ' + index);
    });

    it('distinguishes positive and negative zero when changing a selection', () => {
        fixture.componentRef.setInput('options', [
            { label: 'Plus', value: 0 },
            { label: 'Minus', value: -0 },
        ]);
        const changed = vi.fn();
        component.registerOnChange(changed);
        component.writeValue(0);
        fixture.detectChanges();
        openPanel();
        options()[1].click();
        fixture.detectChanges();
        expect(changed.mock.calls[0][0]).toBe(-0);
        expect(labelText()).toBe('Minus');
        openPanel();
        expect(options().map((row) => row.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    });

    it('keeps distinct object references even when their labels and ids coincide', () => {
        const first = { id: 1, label: 'Alpha' };
        const second = { ...first };
        fixture.componentRef.setInput('options', [first, second]);
        fixture.componentRef.setInput('optionValue', undefined);
        const changed = vi.fn();
        component.registerOnChange(changed);
        component.writeValue(first);
        fixture.detectChanges();
        openPanel();
        expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual(['true', 'false']);
        options()[1].click();
        expect(changed.mock.calls[0][0]).toBe(second);
    });

    it('uses closed-trigger typeahead and skips disabled options', () => {
        fixture.componentRef.setInput('options', [{ label: 'Blocked', value: 'x', unavailable: true }, ...OPTIONS]);
        fixture.componentRef.setInput('optionDisabled', 'unavailable');
        fixture.detectChanges();
        const changed = vi.fn();
        component.registerOnChange(changed);
        press('b');
        expect(changed).toHaveBeenCalledExactlyOnceWith('b');
        expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
        openPanel();
        expect(options()[0].getAttribute('aria-disabled')).toBe('true');
        options()[0].click();
        expect(changed).toHaveBeenCalledOnce();
    });

    it.each(['Escape', 'Tab'])('closes on %s without committing a highlight', (key) => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        openPanel();
        press('End');
        press(key);
        expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
        expect(changed).not.toHaveBeenCalled();
    });

    it('does not commit a removed option and resumes keyboard navigation after the results shrink', async () => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        triggerButton().focus();
        press('ArrowDown');
        await vi.waitFor(() => expect(triggerButton().getAttribute('aria-activedescendant')).toBe(options()[0].id));
        press('End');
        expect(triggerButton().getAttribute('aria-activedescendant')).toBe(options()[2].id);
        fixture.componentRef.setInput('options', OPTIONS.slice(0, 1));
        fixture.detectChanges();
        await vi.waitFor(() => expect([null, options()[0].id]).toContain(triggerButton().getAttribute('aria-activedescendant')));
        press('ArrowDown');
        press('Enter');
        expect(changed).toHaveBeenCalledExactlyOnceWith('a');
    });

    it('reflects required and disables an already open control', () => {
        fixture.componentRef.setInput('required', true);
        fixture.detectChanges();
        expect(triggerButton().getAttribute('aria-required')).toBe('true');
        openPanel();
        component.setDisabledState(true);
        fixture.detectChanges();
        expect(triggerButton().disabled).toBe(true);
        expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
        triggerButton().click();
        expect(triggerButton().getAttribute('aria-expanded')).toBe('false');
    });

    it('resets the filter when a disabled search is reopened', async () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        const queries = vi.fn();
        component.filterTextChange.subscribe(queries);
        openPanel();
        search('bra');
        component.setDisabledState(true);
        fixture.detectChanges();
        await vi.waitFor(() => expect(queries.mock.calls).toEqual([['bra'], ['']]));
        component.setDisabledState(false);
        fixture.detectChanges();
        openPanel();
        expect(options()).toHaveLength(3);
    });

    it('clears with undefined, touches the control and restores focus', () => {
        fixture.componentRef.setInput('showClear', true);
        const changed = vi.fn();
        const touched = vi.fn();
        component.registerOnChange(changed);
        component.registerOnTouched(touched);
        component.writeValue('a');
        fixture.detectChanges();
        const clear = fixture.debugElement.query(By.css('button[aria-label="Clear selection"]')).nativeElement as HTMLButtonElement;
        clear.focus();
        clear.click();
        fixture.detectChanges();
        expect(changed).toHaveBeenCalledExactlyOnceWith(undefined);
        expect(touched).toHaveBeenCalled();
        expect(document.activeElement).toBe(triggerButton());
    });

    it('only requests committed filter text from a search during composition', () => {
        fixture.componentRef.setInput('filter', true);
        fixture.detectChanges();
        const queries = vi.fn();
        component.filterTextChange.subscribe(queries);
        openPanel();
        const field = document.querySelector<HTMLInputElement>('input[role="combobox"]')!;
        field.value = '学';
        field.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true }));
        fixture.detectChanges();
        expect(queries).not.toHaveBeenCalled();
        field.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
        field.dispatchEvent(new InputEvent('input', { bubbles: true }));
        fixture.detectChanges();
        expect(queries).toHaveBeenCalledExactlyOnceWith('学');
    });

    it('narrows options by the configured fields and selects the corresponding typed value', async () => {
        fixture.componentRef.setInput('options', [
            { label: 'Alpha', value: 1, login: 'ab' },
            { label: 'Bravo', value: 2, login: 'alpha' },
        ]);
        fixture.componentRef.setInput('filter', true);
        fixture.componentRef.setInput('filterBy', 'login, email');
        const changes = vi.fn();
        const queries = vi.fn();
        component.selectionChange.subscribe(changes);
        component.filterTextChange.subscribe(queries);
        fixture.detectChanges();
        openPanel();
        const field = search(' ALPHA ');
        expect(options().map((option) => option.textContent?.trim())).toEqual(['Bravo']);
        expect(queries).toHaveBeenCalledExactlyOnceWith('ALPHA');
        press('Enter', field);
        expect(changes).toHaveBeenCalledExactlyOnceWith(2);
        await vi.waitFor(() => expect(queries).toHaveBeenLastCalledWith(''));
    });
});

describe('TumAetUiSelectComponent with [(ngModel)]', () => {
    @Component({
        imports: [TumAetUiSelectComponent, FormsModule],
        template: `<tumaet-ui-select ariaLabel="Letters" [(ngModel)]="value" [options]="options" optionLabel="label" optionValue="value" />`,
    })
    class NgModelHostComponent {
        readonly options = OPTIONS;
        value = signal<string | undefined>('a');
    }

    it('two-way binds the primitive value through ngModel', async () => {
        await TestBed.configureTestingModule({ imports: [NgModelHostComponent] }).compileComponents();
        const fixture = TestBed.createComponent(NgModelHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const trigger = fixture.debugElement.query(By.css('button[aria-haspopup="listbox"]')).nativeElement as HTMLButtonElement;
        expect(trigger.textContent?.trim()).toBe('Alpha');

        trigger.click();
        fixture.detectChanges();
        (document.querySelectorAll('[role="option"]')[2] as HTMLElement).click();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(fixture.componentInstance.value()).toBe('c');
        fixture.destroy();
    });
});

describe('TumAetUiSelectComponent with reactive formControl', () => {
    @Component({
        imports: [TumAetUiSelectComponent, ReactiveFormsModule],
        template: `<tumaet-ui-select ariaLabel="Letters" [formControl]="control" [options]="options" optionLabel="label" optionValue="value" />`,
    })
    class ReactiveHostComponent {
        readonly options = OPTIONS;
        readonly control = new FormControl<string | undefined>('b');
    }

    it('reflects and updates the FormControl value, and honors control.disable()', async () => {
        await TestBed.configureTestingModule({ imports: [ReactiveHostComponent] }).compileComponents();
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.detectChanges();

        const trigger = fixture.debugElement.query(By.css('button[aria-haspopup="listbox"]')).nativeElement as HTMLButtonElement;
        expect(trigger.textContent?.trim()).toBe('Bravo');

        trigger.click();
        fixture.detectChanges();
        (document.querySelectorAll('[role="option"]')[0] as HTMLElement).click();
        fixture.detectChanges();
        expect(fixture.componentInstance.control.value).toBe('a');

        fixture.componentInstance.control.disable();
        fixture.detectChanges();
        expect(trigger.disabled).toBe(true);
        fixture.destroy();
    });
});

describe('TumAetUiSelectComponent with a FormControl updated on blur', () => {
    @Component({
        imports: [TumAetUiSelectComponent, ReactiveFormsModule],
        template: `<tumaet-ui-select
            ariaLabel="Letters"
            [formControl]="control"
            [options]="options"
            optionLabel="label"
            optionValue="value"
            [filter]="true"
            (filterTextChange)="search()"
        />`,
    })
    class BlurHostComponent {
        readonly options = OPTIONS;
        readonly control = new FormControl<string | undefined>('a', { updateOn: 'blur' });
        readonly valuesSeenBySearch: (string | null | undefined)[] = [];

        search(): void {
            this.valuesSeenBySearch.push(this.control.value);
        }
    }

    it('commits the selection before it reports the search reset, so a server search can keep the selected option', async () => {
        await TestBed.configureTestingModule({ imports: [BlurHostComponent] }).compileComponents();
        const fixture = TestBed.createComponent(BlurHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();

        const trigger = fixture.debugElement.query(By.css('button[aria-haspopup="listbox"]')).nativeElement as HTMLButtonElement;
        trigger.click();
        fixture.detectChanges();
        const field = document.querySelector('input[role="combobox"]') as HTMLInputElement;
        field.value = 'ra';
        field.dispatchEvent(new Event('input'));
        fixture.detectChanges();
        (document.querySelector('[role="option"]:not([hidden])') as HTMLElement).click();
        fixture.detectChanges();

        await vi.waitFor(() => expect(fixture.componentInstance.valuesSeenBySearch).toEqual(['a', 'b']));
        expect(fixture.componentInstance.control.value).toBe('b');
        fixture.destroy();
    });
});

@Component({
    imports: [TumAetUiSelectComponent],
    template: `
        <ng-template #mark let-option
            ><span class="mark">{{ option.value }}</span></ng-template
        >
        <tumaet-ui-select ariaLabel="Code" [options]="options" optionLabel="label" optionValue="value" [optionIcon]="mark" />
    `,
})
class OptionTemplateHost {
    readonly options = OPTIONS;
}

it('renders the original option in the decorative template while the form uses its value', async () => {
    const host = TestBed.createComponent(OptionTemplateHost);
    await host.whenStable();
    const trigger = host.nativeElement.querySelector('[role="combobox"]') as HTMLButtonElement;
    trigger.click();
    await host.whenStable();
    const option = document.querySelector<HTMLElement>('[role="option"]')!;
    expect(option.querySelector('[aria-hidden="true"] .mark')?.textContent).toBe('a');
    option.click();
    await host.whenStable();
    expect(trigger.querySelector('[aria-hidden="true"] .mark')?.textContent).toBe('a');
});
