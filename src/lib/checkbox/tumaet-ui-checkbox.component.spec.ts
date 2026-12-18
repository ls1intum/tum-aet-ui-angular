import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { checkIcon, minusIcon } from '../internal/icon';
import { TumAetUiCheckboxChangeEvent, TumAetUiCheckboxComponent } from './tumaet-ui-checkbox.component';

describe('TumAetUiCheckboxComponent', () => {
    let fixture: ComponentFixture<TumAetUiCheckboxComponent>;
    let component: TumAetUiCheckboxComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiCheckboxComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiCheckboxComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function input(): HTMLInputElement {
        return fixture.debugElement.query(By.css('input[type="checkbox"]')).nativeElement;
    }

    function tick(): HTMLElement | undefined {
        const icon = fixture.debugElement.query(By.css('.tumaet-ui-checkbox-icon'));
        return icon ? icon.nativeElement : undefined;
    }

    it('renders a native checkbox and no tick when unchecked', () => {
        expect(input()).not.toBeNull();
        expect(input().checked).toBe(false);
        expect(tick()).toBeUndefined();
    });

    it('reflects the bound checked value and shows the tick when checked', () => {
        fixture.componentRef.setInput('checked', true);
        fixture.detectChanges();
        expect(input().checked).toBe(true);
        expect(glyphs()).toEqual([checkIcon]);
    });

    it('emits changed with the new checked value and toggles the model', () => {
        const events: TumAetUiCheckboxChangeEvent[] = [];
        component.changed.subscribe((event) => events.push(event));

        input().click();
        fixture.detectChanges();

        expect(events).toHaveLength(1);
        expect(events[0].checked).toBe(true);
        expect(events[0].originalEvent).toBeInstanceOf(Event);
        expect(component.checked()).toBe(true);
        expect(tick()).not.toBeUndefined();
    });

    it('forwards inputId, name and aria-label onto the native input', () => {
        fixture.componentRef.setInput('inputId', 'accept');
        fixture.componentRef.setInput('name', 'terms');
        fixture.componentRef.setInput('ariaLabel', 'Accept terms');
        fixture.detectChanges();
        expect(input().id).toBe('accept');
        expect(input().getAttribute('name')).toBe('terms');
        expect(input().getAttribute('aria-label')).toBe('Accept terms');
    });

    it('restores the native value when the form rejects a change synchronously', () => {
        component.registerOnChange(() => component.writeValue(false));
        input().click();
        fixture.detectChanges();
        expect(component.checked()).toBe(false);
        expect(input().checked).toBe(false);
        expect(tick()).toBeUndefined();
    });

    it('references the describing element with aria-describedby, also while disabled', () => {
        expect(input().hasAttribute('aria-describedby')).toBe(false);

        fixture.componentRef.setInput('ariaDescribedBy', 'terms-hint');
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        expect(input().getAttribute('aria-describedby')).toBe('terms-hint');
        expect(input().disabled).toBe(true);
    });

    it('disables the native input and does not emit on a disabled toggle attempt', () => {
        const onChangeSpy = vi.fn();
        component.changed.subscribe(onChangeSpy);
        fixture.componentRef.setInput('checked', true);
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();

        expect(input().disabled).toBe(true);

        input().click();
        input().dispatchEvent(new Event('change'));
        fixture.detectChanges();
        expect(onChangeSpy).not.toHaveBeenCalled();
    });

    function glyphs() {
        return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('svg path'), (path) => path.getAttribute('d'));
    }

    it('renders the dash on a filled box and sets the native indeterminate property when indeterminate', () => {
        fixture.componentRef.setInput('indeterminate', true);
        fixture.detectChanges();

        // indeterminate has no HTML attribute — only the DOM property carries the mixed state to assistive tech.
        expect(input().indeterminate).toBe(true);
        expect(glyphs()).toEqual([minusIcon]);
    });

    it('lets the dash win over the tick when both checked and indeterminate are set', () => {
        fixture.componentRef.setInput('checked', true);
        fixture.componentRef.setInput('indeterminate', true);
        fixture.detectChanges();

        expect(glyphs()).toEqual([minusIcon]);
    });

    it('keeps indeterminate presentation-only: a user toggle still emits a plain boolean', () => {
        const events: TumAetUiCheckboxChangeEvent[] = [];
        component.changed.subscribe((event) => events.push(event));
        fixture.componentRef.setInput('indeterminate', true);
        fixture.detectChanges();

        input().click();
        fixture.detectChanges();

        // Clicking a partial box reports checked=true from the native input (select-all-from-partial); the
        // component neither reads nor mutates `indeterminate`, which the parent owns.
        expect(events).toHaveLength(1);
        expect(events[0].checked).toBe(true);
        expect(component.checked()).toBe(true);
        expect(component.indeterminate()).toBe(true);
        expect(input().indeterminate).toBe(true);
        fixture.componentRef.setInput('indeterminate', false);
        fixture.detectChanges();
        expect(input().indeterminate).toBe(false);
        expect(input().checked).toBe(true);
    });
});

@Component({
    template: `<tumaet-ui-checkbox [(ngModel)]="value" (changed)="lastEvent = $event" />`,
    imports: [TumAetUiCheckboxComponent, FormsModule],
})
class TwoWayNgModelHostComponent {
    value = false;
    lastEvent?: TumAetUiCheckboxChangeEvent;
}

describe('TumAetUiCheckboxComponent (two-way ngModel via CVA)', () => {
    it('writes into and reads back from a two-way [(ngModel)] binding', async () => {
        await TestBed.configureTestingModule({
            imports: [TwoWayNgModelHostComponent],
        }).compileComponents();
        const fixture = TestBed.createComponent(TwoWayNgModelHostComponent);
        const host = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.debugElement.query(By.css('input[type="checkbox"]')).nativeElement as HTMLInputElement;
        expect(input.checked).toBe(false);

        input.click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(host.value).toBe(true);
        expect(host.lastEvent?.checked).toBe(true);
    });
});

@Component({
    template: `<tumaet-ui-checkbox [ngModel]="selected()" [ngModelOptions]="{ standalone: true }" (changed)="toggle()" />`,
    imports: [TumAetUiCheckboxComponent, FormsModule],
})
class ControlledOneWayHostComponent {
    readonly selected = signal(false);
    toggle(): void {
        this.selected.update((v) => !v);
    }
}

describe('TumAetUiCheckboxComponent controlled pattern', () => {
    it('runs the handler and reflects the controlled value flowing back through writeValue', async () => {
        await TestBed.configureTestingModule({
            imports: [ControlledOneWayHostComponent],
        }).compileComponents();
        const fixture = TestBed.createComponent(ControlledOneWayHostComponent);
        const host = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.debugElement.query(By.css('input[type="checkbox"]')).nativeElement as HTMLInputElement;
        expect(input.checked).toBe(false);

        input.click();
        fixture.detectChanges();
        await fixture.whenStable();

        expect(host.selected()).toBe(true);
        expect(input.checked).toBe(true);
    });
});

@Component({
    template: `<form>
        <label><tumaet-ui-checkbox name="terms" [formControl]="control" /> Accept terms</label>
    </form>`,
    imports: [TumAetUiCheckboxComponent, ReactiveFormsModule],
})
class ReactiveHostComponent {
    readonly control = new FormControl(false);
}

describe('TumAetUiCheckboxComponent (reactive formControl via CVA)', () => {
    it('syncs with the FormControl value and honors a disabled control', async () => {
        await TestBed.configureTestingModule({
            imports: [ReactiveHostComponent],
        }).compileComponents();
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        const host = fixture.componentInstance;
        fixture.detectChanges();
        await fixture.whenStable();

        const input = fixture.debugElement.query(By.css('input[type="checkbox"]')).nativeElement as HTMLInputElement;

        const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
        expect(new FormData(form).has('terms')).toBe(false);
        input.focus();
        form.querySelector('label')!.click();
        fixture.detectChanges();
        expect(host.control.value).toBe(true);
        expect(new FormData(form).getAll('terms')).toEqual(['on']);
        expect(host.control.untouched).toBe(true);
        input.blur();
        expect(host.control.touched).toBe(true);

        host.control.disable();
        fixture.detectChanges();
        expect(input.disabled).toBe(true);
        expect(new FormData(form).has('terms')).toBe(false);
        host.control.reset();
        fixture.detectChanges();
        expect(input.checked).toBe(false);
    });
});
