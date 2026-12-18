import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { Component, signal } from '@angular/core';
import { TumAetUiMessageComponent } from './tumaet-ui-message.component';

describe('TumAetUiMessageComponent', () => {
    let fixture: ComponentFixture<TumAetUiMessageComponent>;
    let host: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiMessageComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiMessageComponent);
        host = fixture.nativeElement as HTMLElement;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function text(): HTMLElement {
        return fixture.debugElement.query(By.css('.tumaet-ui-message-text')).nativeElement;
    }

    it('defaults to the info severity', () => {
        expect(host.getAttribute('data-severity')).toBe('info');
    });

    it('announces informational messages without interrupting', () => {
        expect(host.getAttribute('role')).toBe('status');
    });

    it('reflects the severity state', () => {
        fixture.componentRef.setInput('severity', 'error');
        fixture.detectChanges();
        expect(host.getAttribute('data-severity')).toBe('error');
        expect(host.getAttribute('role')).toBe('alert');
    });

    it('renders the text input', () => {
        fixture.componentRef.setInput('text', 'Something went wrong');
        fixture.detectChanges();
        expect(text().textContent?.trim()).toBe('Something went wrong');
    });

    it('offers no dismiss button unless it is dismissible', () => {
        expect(fixture.debugElement.query(By.css('.tumaet-ui-message-dismiss'))).toBeNull();
    });

    it('emits dismissed from a labelled dismiss button', () => {
        fixture.componentRef.setInput('dismissible', true);
        fixture.detectChanges();
        const dismissed = vi.fn();
        fixture.componentInstance.dismissed.subscribe(dismissed);

        const button: HTMLButtonElement = fixture.debugElement.query(By.css('.tumaet-ui-message-dismiss')).nativeElement;
        expect(button.type).toBe('button');
        expect(button.getAttribute('aria-label')).toBe('Dismiss');
        expect(button.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
        button.click();

        expect(dismissed).toHaveBeenCalledOnce();
    });

    it('uses a given accessible name for the dismiss button', () => {
        fixture.componentRef.setInput('dismissible', true);
        fixture.componentRef.setInput('dismissButtonAriaLabel', 'Hide confirmation');
        fixture.detectChanges();
        expect(fixture.debugElement.query(By.css('.tumaet-ui-message-dismiss')).nativeElement.getAttribute('aria-label')).toBe('Hide confirmation');
    });
});

@Component({
    template: `
        <tumaet-ui-message [text]="text()">
            <a href="#docs">Docs link</a>
            <svg tumAetUiIcon viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /></svg>
        </tumaet-ui-message>
    `,
    imports: [TumAetUiMessageComponent],
})
class MessageHostComponent {
    readonly text = signal('');
}

describe('TumAetUiMessageComponent (content projection)', () => {
    it('keeps the decorative icon separate from projected content and plain text', () => {
        const fixture = TestBed.createComponent(MessageHostComponent);
        fixture.detectChanges();
        const host: HTMLElement = fixture.nativeElement;
        const icon = host.querySelector('[aria-hidden="true"] svg');
        expect(icon).not.toBeNull();
        expect(host.querySelector('a')?.textContent).toBe('Docs link');
        expect(host.querySelector('[aria-hidden="true"] a')).toBeNull();

        fixture.componentInstance.text.set('Saved');
        fixture.detectChanges();
        expect(host.querySelector('[aria-hidden="true"] svg')).toBe(icon);
        expect(host.querySelector('a')).toBeNull();
        expect(host.textContent?.trim()).toBe('Saved');
    });
});
