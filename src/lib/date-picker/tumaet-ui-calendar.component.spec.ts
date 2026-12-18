import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import dayjs from 'dayjs/esm';
import utc from 'dayjs/esm/plugin/utc';
import { TUM_AET_UI_TRANSLATOR } from '../i18n/tumaet-ui-translations';
import { TumAetUiCalendarComponent } from './tumaet-ui-calendar.component';

describe('TumAetUiCalendarComponent', () => {
    let component: TumAetUiCalendarComponent;
    let fixture: ComponentFixture<TumAetUiCalendarComponent>;

    beforeEach(async () => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(new Date('2026-07-15T12:00:00'));
        await TestBed.configureTestingModule({ imports: [TumAetUiCalendarComponent] }).compileComponents();
        fixture = TestBed.createComponent(TumAetUiCalendarComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('activeMonth', dayjs('2026-06-01'));
        fixture.detectChanges();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    function days(): HTMLTableCellElement[] {
        return fixture.debugElement.queryAll(By.css('td[role="gridcell"]')).map((d) => d.nativeElement);
    }

    function dayCell(date: string): HTMLTableCellElement {
        const label = new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(dayjs(date).toDate());
        return days().find((cell) => cell.getAttribute('aria-label') === label)!;
    }

    function pressOnFocused(key: string): void {
        (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key }));
    }

    it('renders 7 weekday headers and 42 day cells', () => {
        const headings = fixture.debugElement.queryAll(By.css('thead th'));
        expect(headings).toHaveLength(7);
        expect(headings.every((heading) => heading.attributes['aria-label'])).toBe(true);
        expect(fixture.debugElement.query(By.css('[role="grid"]')).attributes['aria-label']).toContain('2026');
        expect(days().length).toBe(42);
        expect(headings[0].attributes['aria-label']).toBe('Monday');
        expect(days()[0].getAttribute('data-date')).toBe('2026-06-01');
        expect(days()[41].getAttribute('data-date')).toBe('2026-07-12');
    });

    it('includes February 29 in a leap year', () => {
        fixture.componentRef.setInput('activeMonth', dayjs('2024-02-01'));
        fixture.detectChanges();
        expect(dayCell('2024-02-29').textContent).toBe('29');
    });

    it('gives every day cell its ISO date, independent of the locale, so a test can find it', () => {
        const dates = days().map((cell) => cell.getAttribute('data-date'));

        expect(dates).toHaveLength(42);
        expect(dates).toContain('2026-06-15');
        expect(new Set(dates).size).toBe(42);
    });

    it('emits daySelected on click', () => {
        const spy = vi.spyOn(component.daySelected, 'emit');
        days()[10].click();
        expect(spy).toHaveBeenCalledOnce();
        expect(dayjs.isDayjs(spy.mock.calls[0][0])).toBe(true);
    });

    describe('min and max', () => {
        const dayOf = (iso: string) => days().find((cell) => cell.getAttribute('data-date') === iso)!;

        beforeEach(() => {
            fixture.componentRef.setInput('min', dayjs('2026-06-10T15:30'));
            fixture.componentRef.setInput('max', dayjs('2026-06-20T08:00'));
            fixture.detectChanges();
        });

        it('disables the days before min and after max, and only those, whatever the time of day of the limits', () => {
            expect(dayOf('2026-06-09').getAttribute('aria-disabled')).toBe('true');
            expect(dayOf('2026-06-21').getAttribute('aria-disabled')).toBe('true');
            expect(dayOf('2026-06-10').getAttribute('aria-disabled')).toBeNull();
            expect(dayOf('2026-06-15').getAttribute('aria-disabled')).toBeNull();
            expect(dayOf('2026-06-20').getAttribute('aria-disabled')).toBeNull();
        });

        it('selects an allowed day and ignores a click on a disabled one', () => {
            const spy = vi.spyOn(component.daySelected, 'emit');

            dayOf('2026-06-09').click();
            dayOf('2026-06-21').click();
            expect(spy).not.toHaveBeenCalled();

            dayOf('2026-06-10').click();
            expect(spy).toHaveBeenCalledOnce();
            expect((spy.mock.calls[0][0] as dayjs.Dayjs).format('YYYY-MM-DD')).toBe('2026-06-10');
        });

        it('ignores Enter on a disabled day but still lets the focus move onto it', () => {
            const spy = vi.spyOn(component.daySelected, 'emit');
            const disabled = dayOf('2026-06-09');

            disabled.focus();
            disabled.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

            expect(spy).not.toHaveBeenCalled();
            expect(document.activeElement).toBe(disabled);
        });

        it('leaves every day enabled when no limit is set', () => {
            fixture.componentRef.setInput('min', undefined);
            fixture.componentRef.setInput('max', undefined);
            fixture.detectChanges();

            expect(days().filter((cell) => cell.getAttribute('aria-disabled') === 'true')).toHaveLength(0);
        });
    });

    it('emits monthChange from the next button', () => {
        const spy = vi.spyOn(component.monthChange, 'emit');
        fixture.debugElement.query(By.css('button[aria-label^="Next month:"]')).nativeElement.click();
        expect(spy).toHaveBeenCalledOnce();
        expect((spy.mock.calls[0][0] as dayjs.Dayjs).month()).toBe(6);
    });

    it('marks the selected day with aria-selected', () => {
        fixture.componentRef.setInput('selected', dayjs('2026-06-15'));
        fixture.detectChanges();
        expect(fixture.debugElement.query(By.css('td[aria-selected="true"]'))).toBeTruthy();
    });

    it('moves roving focus with ArrowRight and selects with Enter', () => {
        const spy = vi.spyOn(component.daySelected, 'emit');
        const cells = days();
        cells[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
        fixture.detectChanges();
        cells[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        expect(spy).toHaveBeenCalledOnce();
    });

    it('navigates the grid with ArrowDown/Up/Left/Home/End', () => {
        const cells = days();
        cells[10].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
        expect(document.activeElement).toBe(cells[17]);
        cells[17].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(document.activeElement).toBe(cells[16]);
        cells[16].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
        expect(document.activeElement).toBe(cells[9]);
        cells[9].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
        expect(document.activeElement).toBe(cells[7]);
        cells[7].dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
        expect(document.activeElement).toBe(cells[13]);
    });

    it('continues into the adjacent month at the grid boundary', async () => {
        const monthChange = vi.spyOn(component.monthChange, 'emit');
        dayCell('2026-06-01').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
        expect(monthChange.mock.calls[0][0].isSame(dayjs('2026-05-01'), 'month')).toBe(true);

        fixture.componentRef.setInput('activeMonth', dayjs('2026-05-01'));
        fixture.detectChanges();
        await vi.waitFor(() => expect(document.activeElement).toBe(dayCell('2026-05-31')));
    });

    it('changes the month via PageUp/PageDown and the previous button', () => {
        const spy = vi.spyOn(component.monthChange, 'emit');
        const cells = days();
        cells[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown' }));
        cells[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp' }));
        fixture.debugElement.query(By.css('button[aria-label^="Previous month:"]')).nativeElement.click();
        expect(spy).toHaveBeenCalledTimes(3);
    });

    it('restores roving focus to the grid after a keyboard month change (PageDown)', async () => {
        const cells = days();
        cells[10].focus();
        cells[10].dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown' }));
        fixture.componentRef.setInput('activeMonth', dayjs('2026-07-01'));
        fixture.detectChanges();
        await vi.waitFor(() => expect(document.activeElement?.getAttribute('role')).toBe('gridcell'));
        expect(document.activeElement).not.toBe(document.body);
    });

    it('preserves the focused day-of-month across PageDown (arrow to June 11 → July 11, not July 1)', async () => {
        days()[0].focus();
        pressOnFocused('ArrowDown');
        pressOnFocused('ArrowRight');
        pressOnFocused('ArrowRight');
        pressOnFocused('ArrowRight');
        await vi.waitFor(() => expect(document.activeElement).toBe(dayCell('2026-06-11')));
        pressOnFocused('PageDown');
        fixture.componentRef.setInput('activeMonth', dayjs('2026-07-01'));
        fixture.detectChanges();
        await vi.waitFor(() => expect(document.activeElement).toBe(dayCell('2026-07-11')));
    });

    it('preserves the focused day-of-month across PageUp (June 11 → May 11)', async () => {
        fixture.componentRef.setInput('selected', dayjs('2026-06-11'));
        fixture.detectChanges();
        dayCell('2026-06-11').dispatchEvent(new KeyboardEvent('keydown', { key: 'PageUp' }));
        fixture.componentRef.setInput('activeMonth', dayjs('2026-05-01'));
        fixture.detectChanges();
        await vi.waitFor(() => expect(document.activeElement).toBe(dayCell('2026-05-11')));
    });

    it('clamps the preserved day into a shorter month on PageDown (Jan 31 → Feb 28)', async () => {
        fixture.componentRef.setInput('activeMonth', dayjs('2026-01-01'));
        fixture.componentRef.setInput('selected', dayjs('2026-01-31'));
        fixture.detectChanges();
        dayCell('2026-01-31').dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown' }));
        fixture.componentRef.setInput('activeMonth', dayjs('2026-02-01'));
        fixture.detectChanges();
        await vi.waitFor(() => expect(document.activeElement).toBe(dayCell('2026-02-28')));
    });
});

it('updates month, weekday, day and navigation labels when the translator locale changes', () => {
    const locale = signal('en-US');
    TestBed.configureTestingModule({
        providers: [{ provide: TUM_AET_UI_TRANSLATOR, useValue: { locale, translate: (key: string, params: { month: string }) => `${key} ${params.month}` } }],
    });
    const fixture = TestBed.createComponent(TumAetUiCalendarComponent);
    fixture.componentRef.setInput('activeMonth', dayjs('2026-06-01'));
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('h2')?.textContent).toBe('June 2026');
    locale.set('de-DE');
    fixture.detectChanges();
    expect(host.querySelector('h2')?.textContent).toBe('Juni 2026');
    expect(host.querySelector('[role="grid"]')?.getAttribute('aria-label')).toBe('Juni 2026');
    expect(host.querySelector('th')?.getAttribute('aria-label')).toBe('Montag');
    expect(host.querySelector('td')?.getAttribute('aria-label')).toBe('Montag, 1. Juni 2026');
    expect(host.querySelector('button')?.getAttribute('aria-label')).toBe('tumAetUi.datePicker.previousMonth Mai 2026');
});

it('names the UTC month each button opens, even when the page locale defaults to a different calendar', () => {
    dayjs.extend(utc);
    const fixture = TestBed.createComponent(TumAetUiCalendarComponent);
    const host: HTMLElement = fixture.nativeElement;
    host.lang = 'fa-IR';
    fixture.componentRef.setInput('activeMonth', dayjs.utc('2026-12-01'));
    fixture.componentInstance.monthChange.subscribe((month) => {
        expect(month.isUTC()).toBe(true);
        fixture.componentRef.setInput('activeMonth', month);
    });
    fixture.detectChanges();

    const [previous, next] = host.querySelectorAll('button');
    const label = new Intl.DateTimeFormat('fa-IR', { calendar: 'gregory', timeZone: 'UTC', month: 'long', year: 'numeric' });
    const december = label.format(Date.UTC(2026, 11));
    const january = label.format(Date.UTC(2027, 0));
    expect(host.querySelector('h2')?.textContent).toBe(december);
    expect(next.getAttribute('aria-label')).toBe(`Next month: ${january}`);
    next.click();
    fixture.detectChanges();
    expect(host.querySelector('h2')?.textContent).toBe(january);
    expect(previous.getAttribute('aria-label')).toBe(`Previous month: ${december}`);
});
