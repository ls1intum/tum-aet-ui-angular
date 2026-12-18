import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TumAetUiFormFieldComponent } from '../form-field';
import { TumAetUiInputDirective } from './index';

@Component({
    imports: [TumAetUiInputDirective, TumAetUiFormFieldComponent],
    template: `
        <tumaet-ui-form-field label="Description" hint="Optional" error="Too long" [invalid]="invalid()">
            <textarea tumAetUiTextarea aria-describedby="limit format" [tumAetUiInputDescribedBy]="description()"></textarea>
        </tumaet-ui-form-field>
        <p id="limit">100 characters maximum</p>
        <p id="format">Plain text</p>
    `,
})
class DescribedInputHost {
    readonly description = signal('format  limit');
    readonly invalid = signal(false);
}

describe('TumAetUiInputDirective', () => {
    it('references each description once and keeps the field hint or error last', async () => {
        const fixture = TestBed.createComponent(DescribedInputHost);
        await fixture.whenStable();
        const host = fixture.nativeElement as HTMLElement;
        const field = host.querySelector('textarea')!;
        const hint = host.querySelector('.tumaet-ui-form-field-hint')!;
        expect(field.getAttribute('aria-describedby')).toBe(`format limit ${hint.id}`);

        fixture.componentInstance.description.set('  ');
        fixture.componentInstance.invalid.set(true);
        await fixture.whenStable();
        const error = host.querySelector('[role="alert"]')!;
        expect(field.getAttribute('aria-describedby')).toBe(`limit format ${error.id}`);
    });
});
