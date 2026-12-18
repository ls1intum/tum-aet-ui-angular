import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TumAetUiIconFieldComponent } from './tumaet-ui-icon-field.component';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';

@Component({
    template: `
        <tumaet-ui-icon-field>
            @if (showIcon()) {
                <svg tumAetUiIcon viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" /></svg>
            }
            <input tumAetUiInput type="text" aria-label="Course" />
        </tumaet-ui-icon-field>
    `,
    imports: [TumAetUiIconFieldComponent, TumAetUiInputDirective],
})
class IconFieldHostComponent {
    readonly showIcon = signal(true);
}

describe('TumAetUiIconFieldComponent', () => {
    let fixture: ComponentFixture<IconFieldHostComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [IconFieldHostComponent] }).compileComponents();
        fixture = TestBed.createComponent(IconFieldHostComponent);
        fixture.detectChanges();
        await fixture.whenStable();
    });

    function field(): HTMLInputElement {
        return fixture.debugElement.query(By.css('input')).nativeElement;
    }

    it('hides the projected icon from assistive technology and leaves the input labelled', () => {
        expect(field().getAttribute('aria-label')).toBe('Course');
        expect(field().closest('[aria-hidden="true"]')).toBeNull();
        expect(fixture.nativeElement.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
    });

    it('clears the icon slot without replacing the input', () => {
        const input = field();
        fixture.componentInstance.showIcon.set(false);
        fixture.detectChanges();
        expect(fixture.nativeElement.querySelector('svg')).toBeNull();
        expect(field()).toBe(input);
    });
});
