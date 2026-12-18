import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output } from '@angular/core';
import dayjs from 'dayjs/esm';
import { TumAetUiIconComponent, chevronLeftIcon, chevronRightIcon } from '../internal/icon';
import { Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks } from '@ui-sdk/angular/calendar';
import { pageLocale } from '@ui-sdk/core';
import { dateParts, formatDate } from '@ui-sdk/core/date';
import { isDayOutsideRange } from './tumaet-ui-date-picker.util';
import { TUM_AET_UI_TRANSLATOR } from '../i18n/tumaet-ui-translations';

/** Adapts the SDK's ISO dates to the picker's Dayjs values and translated month buttons. */
@Component({
    selector: 'tumaet-ui-calendar',
    host: { class: 'tumaet:block tumaet:w-72 tumaet:max-w-full' },
    styleUrl: './tumaet-ui-calendar.component.css',
    templateUrl: './tumaet-ui-calendar.component.html',
    imports: [Calendar, CalendarDay, CalendarGrid, CalendarHeading, CalendarNext, CalendarPrevious, CalendarWeekday, CalendarWeekdays, CalendarWeeks, TumAetUiIconComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiCalendarComponent {
    private readonly translator = inject(TUM_AET_UI_TRANSLATOR);
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

    readonly selected = input<dayjs.Dayjs>();
    readonly activeMonth = input.required<dayjs.Dayjs>();
    readonly disabled = input(false);
    readonly min = input<dayjs.Dayjs>();
    readonly max = input<dayjs.Dayjs>();
    readonly daySelected = output<dayjs.Dayjs>();
    readonly monthChange = output<dayjs.Dayjs>();

    protected readonly previousMonthIcon = chevronLeftIcon;
    protected readonly nextMonthIcon = chevronRightIcon;
    protected readonly locale = computed(() => this.translator.locale?.() ?? pageLocale(this.host.nativeElement));

    // SDK min/max stop arrow navigation. Unavailable days stay reachable so their disabled state can be announced.
    protected readonly unavailable = computed(() => {
        const min = this.min();
        const max = this.max();
        const month = this.activeMonth();
        return min || max ? (iso: string) => isDayOutsideRange(calendarDate(month, iso), min, max) : undefined;
    });

    protected selectDay(iso: string | null): void {
        // In single selection mode the SDK reports a second activation as null
        // with deselectable enabled. The picker uses it to repair an invalid draft.
        const day = iso ? calendarDate(this.activeMonth(), iso) : this.selected();
        if (day && !this.disabled()) {
            this.daySelected.emit(day);
        }
    }

    protected showMonth(month: string): void {
        this.monthChange.emit(calendarDate(this.activeMonth(), `${month}-01`));
    }

    protected monthLabel(key: string, target: string): string {
        this.translator.translationChanges?.();
        const month = formatDate(`${target}-01`, this.locale(), { month: 'long', year: 'numeric' });
        return this.translator.translate(key, { month });
    }
}

// Apply the civil date in the same time zone as the displayed month, including for UTC Dayjs values.
function calendarDate(month: dayjs.Dayjs, iso: string): dayjs.Dayjs {
    const { year, month: monthNumber, day } = dateParts(iso)!;
    return month
        .startOf('month')
        .year(year)
        .month(monthNumber - 1)
        .date(day);
}
