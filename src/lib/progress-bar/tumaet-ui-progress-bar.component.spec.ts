import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TumAetUiProgressBarComponent } from './index';

@Component({
    imports: [TumAetUiProgressBarComponent],
    template: `<tumaet-ui-progress-bar ariaLabel="Grading" [value]="30" [showValue]="false">6 of 20 graded</tumaet-ui-progress-bar>`,
})
class ProjectedProgress {}

describe('TumAetUiProgressBarComponent', () => {
    function render() {
        const fixture = TestBed.createComponent(TumAetUiProgressBarComponent);
        fixture.componentRef.setInput('ariaLabel', 'Course completion');
        fixture.detectChanges();
        const bar = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role="progressbar"]')!;
        return { fixture, bar };
    }

    it('exposes a named task with a default reading of zero', () => {
        const { bar } = render();
        expect(bar.getAttribute('aria-label')).toBe('Course completion');
        expect(bar.getAttribute('aria-valuemin')).toBe('0');
        expect(bar.getAttribute('aria-valuemax')).toBe('100');
        expect(bar.getAttribute('aria-valuenow')).toBe('0');
        expect(bar.textContent.trim()).toBe('');
    });

    it.each([
        [42.5, 42.5],
        [130, 100],
        [-10, 0],
        [Number.NaN, 0],
        [Number.POSITIVE_INFINITY, 0],
    ])('keeps the fill, reading and label in sync for %s', async (value, expected) => {
        const { fixture, bar } = render();
        fixture.componentRef.setInput('value', value);
        await fixture.whenStable();
        expect(bar.getAttribute('aria-valuenow')).toBe(String(expected));
        expect(bar.getAttribute('aria-valuetext')).toBe(`${expected}%`);
        expect(bar.querySelector<HTMLElement>('[data-slot="progress-indicator"]')!.style.width).toBe(`${expected}%`);
        expect(bar.textContent.trim()).toBe(expected === 0 ? '' : `${expected}%`);
    });

    it('keeps the percentage accessible when changing or hiding the visible label', async () => {
        const { fixture, bar } = render();
        fixture.componentRef.setInput('value', 7);
        fixture.componentRef.setInput('unit', ' pts');
        await fixture.whenStable();
        expect(bar.textContent.trim()).toBe('7 pts');
        expect(bar.getAttribute('aria-valuetext')).toBe('7%');
        fixture.componentRef.setInput('showValue', false);
        await fixture.whenStable();
        expect(bar.textContent.trim()).toBe('');
        expect(bar.getAttribute('aria-valuenow')).toBe('7');
    });

    it('retains a projected count when the default label is disabled', () => {
        const fixture = TestBed.createComponent(ProjectedProgress);
        fixture.detectChanges();
        const bar = (fixture.nativeElement as HTMLElement).querySelector('[role="progressbar"]')!;
        expect(bar.textContent.trim()).toBe('6 of 20 graded');
        expect(bar.getAttribute('aria-valuetext')).toBe('30%');
    });
});
