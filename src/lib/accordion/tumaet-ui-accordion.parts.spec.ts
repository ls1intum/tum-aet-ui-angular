import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TumAetUiAccordionParts } from './index';

@Component({
    imports: [TumAetUiAccordionParts],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div uiAccordion [(value)]="open" [multiple]="multiple()" [disabled]="disabled()" [collapsible]="collapsible()">
            <div uiAccordionItem value="languages">
                <h3 uiAccordionHeader><button uiAccordionTrigger>Languages</button></h3>
                <div uiAccordionPanel keepMounted>
                    <label>Language <input /></label>
                </div>
            </div>
            <div uiAccordionItem value="grading">
                <h3 uiAccordionHeader><button uiAccordionTrigger>Grading</button></h3>
                <div *uiAccordionPanel><a href="#grading">View results</a></div>
            </div>
            <div uiAccordionItem value="solutions" disabled>
                <h3 uiAccordionHeader><button uiAccordionTrigger>Solutions</button></h3>
                <div uiAccordionPanel keepMounted>Available after the deadline</div>
            </div>
        </div>
    `,
})
class AccordionHost {
    readonly open = signal<string[]>([]);
    readonly multiple = signal(false);
    readonly disabled = signal(false);
    readonly collapsible = signal(true);
}

describe('TumAetUiAccordionParts', () => {
    let fixture: ComponentFixture<AccordionHost>;
    let host: AccordionHost;
    let element: HTMLElement;
    let languages: HTMLButtonElement;
    let grading: HTMLButtonElement;
    let solutions: HTMLButtonElement;

    beforeEach(async () => {
        fixture = TestBed.createComponent(AccordionHost);
        host = fixture.componentInstance;
        element = fixture.nativeElement as HTMLElement;
        await fixture.whenStable();
        [languages, grading, solutions] = Array.from(element.querySelectorAll('h3 button'));
    });

    it('links each mounted region to its heading button', () => {
        const regions = element.querySelectorAll<HTMLElement>('[role="region"]');
        expect(regions).toHaveLength(2);
        [languages, solutions].forEach((trigger, index) => {
            expect(trigger.getAttribute('aria-expanded')).toBe('false');
            expect(trigger.getAttribute('aria-controls')).toBe(regions[index].id);
            expect(regions[index].getAttribute('aria-labelledby')).toBe(trigger.id);
            expect(regions[index].hidden).toBe(true);
        });
        expect(grading.hasAttribute('aria-controls')).toBe(false);
    });

    it('reports the open key, replaces it on a second choice and allows closing the last item', async () => {
        languages.click();
        await fixture.whenStable();
        expect(host.open()).toEqual(['languages']);
        grading.click();
        await fixture.whenStable();
        expect(host.open()).toEqual(['grading']);
        expect(languages.getAttribute('aria-expanded')).toBe('false');
        expect(grading.getAttribute('aria-expanded')).toBe('true');
        grading.click();
        await fixture.whenStable();
        expect(host.open()).toEqual([]);
    });

    it('retains the mounted field but removes the structural panel when closed', async () => {
        host.open.set(['languages']);
        await fixture.whenStable();
        const field = element.querySelector('input')!;
        field.value = 'Python';
        host.open.set(['grading']);
        await fixture.whenStable();
        expect(field.closest('[hidden]')).not.toBeNull();
        expect(element.querySelector('a')?.closest('[role="region"]')?.id).toBe(grading.getAttribute('aria-controls'));
        host.open.set(['languages']);
        await fixture.whenStable();
        expect(element.querySelector('a')).toBeNull();
        expect(element.querySelector('input')).toBe(field);
        expect(field.value).toBe('Python');
        expect(field.closest('[hidden]')).toBeNull();
    });

    it('returns focus to the trigger when a controlled panel closes around focus', async () => {
        host.open.set(['languages']);
        await fixture.whenStable();
        element.querySelector('input')!.focus();
        host.open.set([]);
        await fixture.whenStable();
        expect(document.activeElement).toBe(languages);
    });

    it('adds and removes independent keys in multiple mode', async () => {
        host.multiple.set(true);
        host.open.set(['languages']);
        await fixture.whenStable();
        grading.click();
        await fixture.whenStable();
        expect(host.open()).toEqual(['languages', 'grading']);
        languages.click();
        await fixture.whenStable();
        expect(host.open()).toEqual(['grading']);
    });

    it('keeps disabled items and groups focusable without changing expansion', async () => {
        solutions.focus();
        expect(document.activeElement).toBe(solutions);
        expect(solutions.getAttribute('aria-disabled')).toBe('true');
        solutions.click();
        await fixture.whenStable();
        expect(host.open()).toEqual([]);
        host.disabled.set(true);
        await fixture.whenStable();
        expect(languages.getAttribute('aria-disabled')).toBe('true');
        languages.click();
        await fixture.whenStable();
        expect(host.open()).toEqual([]);
    });

    it('locks the open trigger until another answer is chosen when collapsing is off', async () => {
        host.collapsible.set(false);
        host.open.set(['languages']);
        await fixture.whenStable();
        expect(languages.getAttribute('aria-disabled')).toBe('true');
        languages.click();
        await fixture.whenStable();
        expect(host.open()).toEqual(['languages']);
        grading.click();
        await fixture.whenStable();
        expect(host.open()).toEqual(['grading']);
    });
});
