import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { TumAetUiSearchFieldComponent } from './tumaet-ui-search-field.component';

describe('TumAetUiSearchFieldComponent', () => {
    let fixture: ComponentFixture<TumAetUiSearchFieldComponent>;
    let component: TumAetUiSearchFieldComponent;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiSearchFieldComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiSearchFieldComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    function input(): HTMLInputElement {
        return fixture.debugElement.query(By.css('input')).nativeElement;
    }

    function clearButton(): HTMLButtonElement | undefined {
        return fixture.debugElement.query(By.css('button'))?.nativeElement;
    }

    function type(term: string): void {
        input().value = term;
        input().dispatchEvent(new Event('input'));
        fixture.detectChanges();
    }

    it('emits every keystroke as the term', () => {
        const emitted: string[] = [];
        component.value.subscribe((value) => emitted.push(value));

        type('al');
        type('alp');

        expect(emitted).toEqual(['al', 'alp']);
    });

    it('filters once when the input method commits a term, with or without a final input event', () => {
        const emitted: string[] = [];
        component.value.subscribe((value) => emitted.push(value));
        input().value = '学';
        input().dispatchEvent(new InputEvent('input', { isComposing: true }));
        fixture.detectChanges();
        expect(emitted).toEqual([]);
        expect(input().value).toBe('学');
        input().value = '学生';
        input().dispatchEvent(new CompositionEvent('compositionend'));
        expect(emitted).toEqual(['学生']);
        type('学生');
        expect(emitted).toEqual(['学生']);
    });

    it('reflects a term set from outside', () => {
        fixture.componentRef.setInput('value', 'beta');
        fixture.detectChanges();
        expect(input().value).toBe('beta');
    });

    it('offers the clear control only once there is a term', () => {
        expect(clearButton()).toBeUndefined();

        type('gamma');

        expect(clearButton()).toBeDefined();
    });

    it('clears the term and returns focus to the field', () => {
        type('delta');
        const emitted: string[] = [];
        component.value.subscribe((value) => emitted.push(value));

        clearButton()!.click();
        fixture.detectChanges();

        expect(emitted).toEqual(['']);
        expect(input().value).toBe('');
        expect(document.activeElement).toBe(input());
    });

    it('leaves Escape to the input method or an earlier handler', () => {
        type('delta');
        const canceled = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true });
        canceled.preventDefault();
        input().dispatchEvent(canceled);
        expect(component.value()).toBe('delta');

        const composing = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true, isComposing: true });
        input().dispatchEvent(composing);
        expect(composing.defaultPrevented).toBe(false);
        expect(component.value()).toBe('delta');
    });

    it('names the field by its placeholder unless given an explicit label', () => {
        expect(input().getAttribute('aria-label')).toBe('Search');

        // A real key rather than free text, so the assertion fails if the name stops going through tumAetUiTranslate.
        fixture.componentRef.setInput('ariaLabel', 'tumAetUi.select.filter');
        fixture.detectChanges();
        expect(input().getAttribute('aria-label')).toBe('Filter options');
    });

    it('preserves the term and removes the clear action while disabled', async () => {
        type('epsilon');
        fixture.componentRef.setInput('disabled', true);
        await fixture.whenStable();

        expect(input().disabled).toBe(true);
        expect(input().value).toBe('epsilon');
        expect(clearButton()).toBeUndefined();

        fixture.componentRef.setInput('disabled', false);
        await fixture.whenStable();
        expect(clearButton()).toBeDefined();
    });
});
