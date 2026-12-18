import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { TumAetUiPaginatorComponent } from './tumaet-ui-paginator.component';

describe('TumAetUiPaginatorComponent', () => {
    let component: TumAetUiPaginatorComponent;
    let fixture: ComponentFixture<TumAetUiPaginatorComponent>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiPaginatorComponent],
        }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiPaginatorComponent);
        component = fixture.componentInstance;
    });

    afterEach(() => vi.restoreAllMocks());

    function setInputs(total: number, page: number, size = 50): void {
        fixture.componentRef.setInput('totalRecords', total);
        fixture.componentRef.setInput('page', page);
        fixture.componentRef.setInput('pageSize', size);
        fixture.detectChanges();
    }

    function navButton(label: string): HTMLButtonElement {
        return fixture.debugElement.query(By.css(`button[aria-label="${label} page"]`)).nativeElement;
    }

    function pageButtons(): HTMLButtonElement[] {
        return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button')).filter((button) => /^\d+$/.test(button.textContent?.trim() ?? ''));
    }

    it('disables first/previous on the first page', () => {
        setInputs(130, 0);
        expect(navButton('First').disabled).toBe(true);
        expect(navButton('Previous').disabled).toBe(true);
        expect(navButton('Next').disabled).toBe(false);
        expect(navButton('Last').disabled).toBe(false);
    });

    it('disables next/last on the last page', () => {
        setInputs(130, 2);
        expect(navButton('Next').disabled).toBe(true);
        expect(navButton('Last').disabled).toBe(true);
        expect(navButton('First').disabled).toBe(false);
    });

    it('emits pageChange for next/previous/first/last', () => {
        const spy = vi.spyOn(component.pageChange, 'emit');
        setInputs(130, 1);
        navButton('Next').click();
        expect(spy).toHaveBeenLastCalledWith(2);
        navButton('Previous').click();
        expect(spy).toHaveBeenLastCalledWith(0);
        navButton('Last').click();
        expect(spy).toHaveBeenLastCalledWith(2);
        navButton('First').click();
        expect(spy).toHaveBeenLastCalledWith(0);
    });

    it('requests a numeric page size once and leaves page selection to the consumer', async () => {
        const spy = vi.spyOn(component.pageSizeChange, 'emit');
        const changePage = vi.spyOn(component.pageChange, 'emit');
        setInputs(130, 1, 50);
        await fixture.whenStable();
        fixture.detectChanges();
        const select: HTMLSelectElement = fixture.debugElement.query(By.css('select')).nativeElement;
        expect(select.labels?.[0]?.textContent).toContain('Rows per page');
        expect(select.selectedOptions[0].textContent).toBe('50');
        select.value = Array.from(select.options).find((option) => option.textContent === '20')!.value;
        select.dispatchEvent(new Event('change'));
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith(20);
        expect(changePage).not.toHaveBeenCalled();
        expect(component.page()).toBe(1);
        expect(component.pageSize()).toBe(50);
    });

    it('renders the current-page report element', () => {
        setInputs(130, 0);
        const host = fixture.nativeElement as HTMLElement;
        const navigation = host.querySelector('nav');
        const report = host.querySelector('[aria-live="polite"]');
        expect(navigation?.getAttribute('aria-label')).toBe('Pagination');
        expect(report?.textContent).toContain('1–50 of 130');
    });

    it('renders windowed page-number buttons (max 3) and marks the current page', () => {
        setInputs(500, 4, 50);
        const pages = pageButtons();
        expect(pages.length).toBe(3);
        const current = pages.find((button) => button.getAttribute('aria-current') === 'page');
        expect(current?.textContent?.trim()).toBe('5');
    });

    it('requests a different page once and waits for the controlled value before moving the window', () => {
        const spy = vi.spyOn(component.pageChange, 'emit');
        setInputs(500, 4);
        const [previous, current] = pageButtons();
        current.click();
        previous.click();
        expect(spy.mock.calls).toEqual([[3]]);
        expect(current.getAttribute('aria-current')).toBe('page');

        setInputs(500, 3);
        expect(pageButtons().map((button) => button.textContent.trim())).toEqual(['3', '4', '5']);
        expect(pageButtons()[1]).toBe(previous);
        expect(previous.getAttribute('aria-current')).toBe('page');
        expect(spy.mock.calls).toEqual([[3]]);
    });

    it('clamps a stale page for the range and navigation without emitting on a data refresh', () => {
        const spy = vi.spyOn(component.pageChange, 'emit');
        setInputs(500, 9);
        setInputs(130, 9);
        expect(pageButtons().map((button) => button.textContent.trim())).toEqual(['1', '2', '3']);
        expect((fixture.nativeElement as HTMLElement).querySelector('[aria-live="polite"]')?.textContent).toContain('101–130 of 130');
        pageButtons()[2].click();
        navButton('Previous').click();
        expect(spy.mock.calls).toEqual([[1]]);
    });

    it('natively disables all buttons while a page is pending and enables them again', () => {
        const spy = vi.spyOn(component.pageChange, 'emit');
        fixture.componentRef.setInput('disabled', true);
        setInputs(500, 4);
        const buttons = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('button'));
        for (const button of buttons) {
            expect(button.disabled).toBe(true);
            button.click();
        }
        expect(spy).not.toHaveBeenCalled();

        fixture.componentRef.setInput('disabled', false);
        fixture.detectChanges();
        expect(buttons.every((button) => !button.disabled)).toBe(true);
        pageButtons()[0].click();
        expect(spy.mock.calls).toEqual([[3]]);
    });

    it('clamps the display when the page input exceeds the last valid page', () => {
        setInputs(30, 5, 50);
        expect(navButton('Next').disabled).toBe(true);
        expect(navButton('Last').disabled).toBe(true);
        const pages = pageButtons();
        expect(pages.length).toBe(1);
        expect(pages[0].getAttribute('aria-current')).toBe('page');
    });

    it('shows a compact "page / pages" indicator and the plain total for narrow containers', () => {
        setInputs(500, 4, 50);
        const host = fixture.nativeElement as HTMLElement;
        expect(host.querySelector('[data-testid="paginator-page-of"]')?.textContent?.trim()).toBe('5 / 10');
        expect(host.querySelector('[data-testid="paginator-report"]')?.textContent).toContain('500');
    });

    it('respects a hidden size selector even when compact sizing is requested', () => {
        fixture.componentRef.setInput('compactPageSize', true);
        fixture.componentRef.setInput('showRowsPerPage', false);
        setInputs(500, 4);
        expect(fixture.debugElement.query(By.css('select'))).toBeNull();
        expect(navButton('First').disabled).toBe(false);
        expect(navButton('Last').disabled).toBe(false);
    });
});
