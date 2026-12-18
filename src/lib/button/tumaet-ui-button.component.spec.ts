import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { TumAetUiButtonComponent } from './tumaet-ui-button.component';

describe('TumAetUiButtonComponent', () => {
    let component: TumAetUiButtonComponent;
    let fixture: ComponentFixture<TumAetUiButtonComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiButtonComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiButtonComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function nativeButton(): HTMLButtonElement {
        return fixture.debugElement.query(By.css('button')).nativeElement;
    }

    it('forwards the baseline aria-* inputs to the inner native button', () => {
        fixture.componentRef.setInput('ariaExpanded', true);
        fixture.componentRef.setInput('ariaControls', 'menu-1');
        fixture.componentRef.setInput('ariaDescribedBy', 'desc-1');
        fixture.detectChanges();
        const button = nativeButton();
        expect(button.getAttribute('aria-expanded')).toBe('true');
        expect(button.getAttribute('aria-controls')).toBe('menu-1');
        expect(button.getAttribute('aria-describedby')).toBe('desc-1');
        expect(button.hasAttribute('aria-pressed')).toBe(false);
    });

    it('reflects disabled and blocks the click output', () => {
        const emitSpy = vi.spyOn(component.clicked, 'emit');
        fixture.componentRef.setInput('disabled', true);
        fixture.detectChanges();
        const button = nativeButton();
        expect(button.disabled).toBe(true);
        button.click();
        button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(emitSpy).not.toHaveBeenCalled();
    });

    it('emits clicked when enabled', () => {
        const emitSpy = vi.spyOn(component.clicked, 'emit');
        nativeButton().click();
        expect(emitSpy).toHaveBeenCalledOnce();
    });

    it('sets the button type', () => {
        fixture.componentRef.setInput('type', 'submit');
        fixture.detectChanges();
        expect(nativeButton().getAttribute('type')).toBe('submit');
    });

    it('shows a spinner, disables, and blocks clicks while loading', () => {
        const emitSpy = vi.spyOn(component.clicked, 'emit');
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        const button = nativeButton();
        expect(button.disabled).toBe(true);
        expect(button.getAttribute('aria-busy')).toBe('true');
        expect(button.querySelector('tumaet-ui-icon[aria-hidden="true"] svg')).not.toBeNull();
        button.click();
        button.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        expect(emitSpy).not.toHaveBeenCalled();
    });
});

@Component({
    imports: [TumAetUiButtonComponent],
    template: `
        <tumaet-ui-button ariaLabel="Confirm">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12l5 5L20 6" fill="none" stroke="currentColor" /></svg>
        </tumaet-ui-button>
    `,
})
class IconButtonHostComponent {}

describe('TumAetUiButtonComponent (content projection)', () => {
    it('projects an icon directly and forwards its action name to the native button', () => {
        const fixture = TestBed.createComponent(IconButtonHostComponent);
        fixture.detectChanges();
        const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
        expect(button.getAttribute('aria-label')).toBe('Confirm');
        expect(button.querySelector('svg[aria-hidden="true"] path')).not.toBeNull();
        expect(button.querySelector('tumaet-ui-icon')).toBeNull();
    });
});
