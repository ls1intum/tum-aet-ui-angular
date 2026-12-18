import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TumAetUiSelectButtonComponent } from './tumaet-ui-select-button.component';

interface SpanOption {
    label: string;
    value: string;
}

const OPTIONS: SpanOption[] = [
    { label: 'Day', value: 'DAY' },
    { label: 'Week', value: 'WEEK' },
    { label: 'Month', value: 'MONTH' },
];

describe('TumAetUiSelectButtonComponent', () => {
    let fixture: ComponentFixture<TumAetUiSelectButtonComponent>;
    let component: TumAetUiSelectButtonComponent;
    let host: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiSelectButtonComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiSelectButtonComponent);
        component = fixture.componentInstance;
        host = fixture.nativeElement as HTMLElement;
        fixture.componentRef.setInput('options', OPTIONS);
        fixture.componentRef.setInput('optionLabel', 'label');
        fixture.componentRef.setInput('optionValue', 'value');
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function buttons(): HTMLButtonElement[] {
        return Array.from(host.querySelectorAll('button'));
    }

    it('rejects duplicate optionValue keys before the SDK can select the wrong row', () => {
        const changed = vi.fn();
        component.registerOnChange(changed);
        fixture.componentRef.setInput('options', [OPTIONS[0], { ...OPTIONS[1], value: OPTIONS[0].value }]);
        expect(() => fixture.detectChanges()).toThrow(/must have unique keys/);
        expect(changed).not.toHaveBeenCalled();
    });

    it('exposes a toggle-button group and renders one option per entry with its label', () => {
        expect(host.querySelector('[role="group"]')).not.toBeNull();
        const rendered = buttons();
        expect(rendered).toHaveLength(3);
        expect(rendered.map((b) => b.textContent?.trim())).toEqual(['Day', 'Week', 'Month']);
    });

    it('ignores malformed keyed options instead of rendering unnamed controls', () => {
        fixture.componentRef.setInput('options', [null, undefined, {}, { label: null, value: 'EMPTY' }, OPTIONS[0]]);
        fixture.detectChanges();

        expect(buttons().map((button) => button.textContent?.trim())).toEqual(['Day']);
    });

    it('selects on click, updates the CVA value, and emits', () => {
        const changed = vi.fn();
        const onChange = vi.fn();
        component.changed.subscribe(changed);
        component.registerOnChange(onChange);

        buttons()[1].click();
        fixture.detectChanges();

        expect(buttons().map((b) => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false']);
        expect(changed).toHaveBeenCalledWith('WEEK');
        expect(onChange).toHaveBeenCalledWith('WEEK');
    });

    it('reflects the value written through the ControlValueAccessor', () => {
        component.writeValue('MONTH');
        fixture.detectChanges();
        expect(buttons()[2].getAttribute('aria-pressed')).toBe('true');
    });

    it('clears the selection when the selected option is re-clicked (allowEmpty default true)', () => {
        const changed = vi.fn();
        component.changed.subscribe(changed);
        component.writeValue('WEEK');
        fixture.detectChanges();

        buttons()[1].click();
        fixture.detectChanges();

        expect(buttons().every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true);
        expect(changed).toHaveBeenCalledWith(undefined);
    });

    it('keeps the selection when re-clicked with allowEmpty=false', () => {
        fixture.componentRef.setInput('allowEmpty', false);
        component.writeValue('WEEK');
        fixture.detectChanges();

        buttons()[1].click();
        fixture.detectChanges();

        expect(buttons()[1].getAttribute('role')).toBe('radio');
        expect(buttons()[1].getAttribute('aria-checked')).toBe('true');
    });

    it.each([true, false])('keeps form value identity when allowEmpty is %s', (allowEmpty) => {
        const changed = vi.fn();
        component.changed.subscribe(changed);
        const object = { id: 1 };
        const options = [1, '1', Symbol('id'), Symbol('id'), Symbol.for('id'), object, false].map((value, i) => ({ label: String(i), value }));
        fixture.componentRef.setInput('allowEmpty', allowEmpty);
        fixture.componentRef.setInput('options', options);
        fixture.detectChanges();
        for (const [index, option] of options.entries()) {
            buttons()[index].click();
            fixture.detectChanges();
            expect(changed.mock.lastCall?.[0]).toBe(option.value);
        }
        fixture.componentRef.setInput('options', [...options].reverse());
        fixture.detectChanges();
        expect(buttons()[0].getAttribute(allowEmpty ? 'aria-pressed' : 'aria-checked')).toBe('true');
        expect(changed).toHaveBeenCalledTimes(options.length);
        buttons()[1].click();
        fixture.detectChanges();
        expect(changed.mock.lastCall?.[0]).toBe(object);
    });

    it.each([true, false])('keeps the tab stop on the focused value after an earlier option disappears (allowEmpty=%s)', async (allowEmpty) => {
        fixture.componentRef.setInput('allowEmpty', allowEmpty);
        component.writeValue('DAY');
        fixture.detectChanges();
        buttons()[0].focus();
        buttons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
        fixture.detectChanges();
        const week = buttons()[1];
        expect(document.activeElement).toBe(week);
        const refreshed = OPTIONS.slice(1).map((option) => ({ ...option }));
        fixture.componentRef.setInput('options', refreshed);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(document.activeElement).toBe(week);
        expect(buttons().filter((button) => button.tabIndex === 0)).toEqual([week]);
        expect(week.getAttribute(allowEmpty ? 'aria-pressed' : 'aria-checked')).toBe(String(!allowEmpty));
    });

    it('forwards a translated label and a new label reference at runtime', async () => {
        host.setAttribute('aria-label', 'Zeitraum');
        await Promise.resolve();
        fixture.detectChanges();
        const group = host.querySelector('[role="group"]')!;
        expect(group.getAttribute('aria-label')).toBe('Zeitraum');
        host.removeAttribute('aria-label');
        host.setAttribute('aria-labelledby', 'interval-label');
        await Promise.resolve();
        fixture.detectChanges();
        expect(group.hasAttribute('aria-label')).toBe(false);
        expect(group.getAttribute('aria-labelledby')).toBe('interval-label');
    });

    it('disables every option and ignores clicks when disabled', () => {
        const changed = vi.fn();
        component.changed.subscribe(changed);
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        expect(buttons().every((b) => b.getAttribute('aria-disabled') === 'true')).toBe(true);

        buttons()[1].click();
        fixture.detectChanges();
        expect(buttons().every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true);
        expect(changed).not.toHaveBeenCalled();
    });
});

@Component({
    template: `
        <tumaet-ui-select-button [options]="opts" optionValue="value" [itemTemplate]="itemTpl" />
        <ng-template #itemTpl let-option
            ><span class="custom-item">{{ option.label }}</span></ng-template
        >
    `,
    imports: [TumAetUiSelectButtonComponent],
})
class TemplateHostComponent {
    readonly opts = [
        { label: 'All', value: 'ALL' },
        { label: 'Runnable', value: 'RUN' },
    ];
}

describe('TumAetUiSelectButtonComponent (custom item template)', () => {
    it('renders the projected item template with the raw option as context', async () => {
        await TestBed.configureTestingModule({ imports: [TemplateHostComponent] }).compileComponents();
        const fixture = TestBed.createComponent(TemplateHostComponent);
        fixture.detectChanges();
        const custom = Array.from(fixture.nativeElement.querySelectorAll('.custom-item')) as HTMLElement[];
        expect(custom.map((el) => el.textContent?.trim())).toEqual(['All', 'Runnable']);
    });
});

@Component({
    template: `<tumaet-ui-select-button aria-label="Interval" [allowEmpty]="false" [options]="opts" optionLabel="label" optionValue="value" [formControl]="control" />`,
    imports: [TumAetUiSelectButtonComponent, ReactiveFormsModule],
})
class ReactiveHostComponent {
    readonly opts: SpanOption[] = OPTIONS;
    control = new FormControl<string | undefined>('DAY');
}

describe('TumAetUiSelectButtonComponent (reactive forms)', () => {
    it('marks touched only on leaving the group, even without changing the value', () => {
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        fixture.detectChanges();
        const { control } = fixture.componentInstance;
        const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
        buttons[0].focus();
        buttons[1].focus();
        expect(control.untouched).toBe(true);
        buttons[1].blur();
        expect(control.touched).toBe(true);
        expect(control.pristine).toBe(true);
    });

    it('commits a pending updateOn blur value only after leaving the last focused option', () => {
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        const control = new FormControl<string | undefined>('DAY', { updateOn: 'blur' });
        fixture.componentInstance.control = control;
        fixture.detectChanges();
        const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
        buttons[1].focus();
        buttons[1].click();
        fixture.detectChanges();
        expect(buttons[1].getAttribute('aria-checked')).toBe('true');
        buttons[2].focus();
        expect(control.value).toBe('DAY');
        expect(control.untouched).toBe(true);
        buttons[2].blur();
        expect(control.value).toBe('WEEK');
        expect(control.touched).toBe(true);
    });

    it('binds the FormControl value both ways and honors control.disable()', async () => {
        await TestBed.configureTestingModule({ imports: [ReactiveHostComponent] }).compileComponents();
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        fixture.detectChanges();
        const rendered = Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];

        expect(fixture.nativeElement.querySelector('[role="radiogroup"]').getAttribute('aria-label')).toBe('Interval');
        expect(rendered[0].getAttribute('aria-checked')).toBe('true');

        rendered[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.control.value).toBe('WEEK');

        fixture.componentInstance.control.reset();
        fixture.detectChanges();
        expect(rendered.every((button) => button.getAttribute('aria-checked') === 'false')).toBe(true);

        fixture.componentInstance.control.disable();
        fixture.detectChanges();
        expect(rendered.every((button) => button.getAttribute('aria-disabled') === 'true' && button.tabIndex === -1)).toBe(true);
        rendered[1].click();
        fixture.detectChanges();
        expect(fixture.componentInstance.control.value).toBeNull();
    });
});
