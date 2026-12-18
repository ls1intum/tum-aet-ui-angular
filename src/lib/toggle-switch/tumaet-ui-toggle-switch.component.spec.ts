import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { TumAetUiToggleSwitchComponent } from './tumaet-ui-toggle-switch.component';

describe('TumAetUiToggleSwitchComponent', () => {
    let fixture: ComponentFixture<TumAetUiToggleSwitchComponent>;
    let component: TumAetUiToggleSwitchComponent;
    let host: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiToggleSwitchComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiToggleSwitchComponent);
        component = fixture.componentInstance;
        host = fixture.nativeElement as HTMLElement;
        fixture.detectChanges();
    });

    function control(): HTMLButtonElement {
        return host.querySelector('button[role="switch"]')!;
    }

    it('exposes a switch that does not submit its form on click', () => {
        expect(control().type).toBe('button');
        expect(control().getAttribute('aria-checked')).toBe('false');
        expect(control().disabled).toBe(false);
    });

    it('toggles once per activation and emits the new value', () => {
        const changed = vi.fn();
        component.changed.subscribe(changed);
        control().click();
        fixture.detectChanges();
        expect(control().getAttribute('aria-checked')).toBe('true');
        expect(changed).toHaveBeenCalledExactlyOnceWith(true);

        control().click();
        fixture.detectChanges();
        expect(control().getAttribute('aria-checked')).toBe('false');
        expect(changed).toHaveBeenLastCalledWith(false);
    });

    it('reflects form writes and resets without emitting a user change', () => {
        const changed = vi.fn();
        component.changed.subscribe(changed);
        component.writeValue(true);
        fixture.detectChanges();
        expect(control().getAttribute('aria-checked')).toBe('true');
        component.writeValue(null);
        fixture.detectChanges();
        expect(control().getAttribute('aria-checked')).toBe('false');
        expect(changed).not.toHaveBeenCalled();
    });

    it('accepts a synchronous rollback from the form', () => {
        component.registerOnChange(() => component.writeValue(false));
        control().click();
        fixture.detectChanges();
        expect(control().getAttribute('aria-checked')).toBe('false');
        expect(host.querySelector('input')!.checked).toBe(false);
    });

    it('reports the value on activation and touch on blur', () => {
        const onChange = vi.fn();
        const onTouched = vi.fn();
        component.registerOnChange(onChange);
        component.registerOnTouched(onTouched);
        control().focus();
        control().click();
        fixture.detectChanges();
        expect(onChange).toHaveBeenCalledExactlyOnceWith(true);
        expect(onTouched).not.toHaveBeenCalled();
        control().blur();
        expect(onTouched).toHaveBeenCalledOnce();
    });

    it('does not toggle or emit when disabled via the input', () => {
        const changed = vi.fn();
        component.changed.subscribe(changed);
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        expect(control().disabled).toBe(true);

        control().click();
        expect(control().getAttribute('aria-checked')).toBe('false');
        expect(changed).not.toHaveBeenCalled();
    });

    it('respects the reactive-forms disabled state', () => {
        component.setDisabledState(true);
        fixture.detectChanges();
        expect(control().disabled).toBe(true);
        control().click();
        expect(control().getAttribute('aria-checked')).toBe('false');
    });

    it('forwards id and accessible-name attributes to the switch', () => {
        fixture.componentRef.setInput('inputId', 'toggle-feature-x');
        fixture.componentRef.setInput('ariaLabel', 'Feature X');
        fixture.componentRef.setInput('ariaLabelledBy', 'feature-x-label');
        fixture.detectChanges();
        expect(control().id).toBe('toggle-feature-x');
        expect(control().getAttribute('aria-label')).toBe('Feature X');
        expect(control().getAttribute('aria-labelledby')).toBe('feature-x-label');
    });
});

@Component({
    template: `
        <form>
            <label id="notifications-label" for="notifications">Email notifications</label>
            <tumaet-ui-toggle-switch inputId="notifications" aria-labelledby="notifications-label" [formControl]="control" />
            <button type="submit">Save</button>
        </form>
    `,
    imports: [TumAetUiToggleSwitchComponent, ReactiveFormsModule],
})
class ReactiveHostComponent {
    readonly control = new FormControl(false);
}

describe('TumAetUiToggleSwitchComponent (reactive forms)', () => {
    it('lets the SDK submit on Enter once, without toggling or interrupting composition', () => {
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        fixture.detectChanges();
        const form = (fixture.nativeElement as HTMLElement).querySelector('form')!;
        const control = form.querySelector<HTMLButtonElement>('[role="switch"]')!;
        const submit = vi.fn((event: SubmitEvent) => event.preventDefault());
        form.addEventListener('submit', submit);
        control.focus();
        for (const init of [{ isComposing: true }, { keyCode: 229 }, { repeat: true }]) {
            control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init }));
        }
        expect(submit).not.toHaveBeenCalled();
        control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        expect(submit).toHaveBeenCalledOnce();
        expect(fixture.componentInstance.control.value).toBe(false);
    });

    it('writes the FormControl value on click and honors control.disable()', async () => {
        await TestBed.configureTestingModule({
            imports: [ReactiveHostComponent],
        }).compileComponents();
        const fixture = TestBed.createComponent(ReactiveHostComponent);
        fixture.detectChanges();
        const switchInput = fixture.nativeElement.querySelector('button[role="switch"]') as HTMLButtonElement;
        const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;

        label.click();
        fixture.detectChanges();
        expect(label.htmlFor).toBe(switchInput.id);
        expect(switchInput.getAttribute('aria-labelledby')).toBe(label.id);
        expect(switchInput.getAttribute('aria-checked')).toBe('true');
        expect(fixture.componentInstance.control.value).toBe(true);

        fixture.componentInstance.control.disable();
        fixture.detectChanges();
        expect(switchInput.disabled).toBe(true);
    });
});

describe('TumAetUiToggleSwitchComponent accessible name', () => {
    @Component({
        imports: [TumAetUiToggleSwitchComponent],
        template: `
            <tumaet-ui-toggle-switch aria-label="Static name" />
            <tumaet-ui-toggle-switch [ariaLabel]="dynamicName()" />
        `,
    })
    class NamingHostComponent {
        readonly dynamicName = signal('Initial name');
    }

    it('names the inner switch from a static host attribute and from the ariaLabel input', () => {
        TestBed.configureTestingModule({ imports: [NamingHostComponent] });
        const fixture = TestBed.createComponent(NamingHostComponent);
        fixture.detectChanges();

        const switches = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button[role="switch"]');
        expect(switches[0].getAttribute('aria-label')).toBe('Static name');
        expect(switches[1].getAttribute('aria-label')).toBe('Initial name');

        fixture.componentInstance.dynamicName.set('Translated name');
        fixture.detectChanges();
        expect(switches[1].getAttribute('aria-label')).toBe('Translated name');
    });
});
