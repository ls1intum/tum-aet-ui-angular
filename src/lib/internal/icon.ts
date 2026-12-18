import { ChangeDetectionStrategy, Component, input } from '@angular/core';

// Import paths individually so a component only brings the marks it uses.
// Labels belong to the surrounding control. Application artwork stays in projected content.
@Component({
    selector: 'tumaet-ui-icon',
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: { 'aria-hidden': 'true', class: 'tumaet:inline-flex tumaet:shrink-0 tumaet:align-middle' },
    template: `
        <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">
            <path [attr.d]="path()" />
        </svg>
    `,
})
export class TumAetUiIconComponent {
    readonly path = input.required<string>();
}

export const checkIcon = 'M4 12l5 5L20 6';
export const closeIcon = 'M5 5l14 14M19 5L5 19';
export const minusIcon = 'M4 12h16';
export const plusIcon = 'M4 12h16M12 4v16';
export const searchIcon = 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6';
export const spinnerIcon = 'M12 3a9 9 0 1 1-9 9';
export const helpIcon = 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14M12 17h.01';

export const chevronLeftIcon = 'M15 5l-7 7 7 7';
export const chevronRightIcon = 'M9 5l7 7-7 7';
export const chevronUpIcon = 'M5 15l7-7 7 7';
export const chevronDownIcon = 'M5 9l7 7 7-7';
export const firstIcon = 'M11 6l-6 6 6 6M19 6l-6 6 6 6';
export const lastIcon = 'M5 6l6 6-6 6M13 6l6 6-6 6';
export const sortUpIcon = 'M6 10l6-6 6 6M12 4v16';
export const sortDownIcon = 'M6 14l6 6 6-6M12 4v16';
export const sortIcon = 'M7 9l5-5 5 5M7 15l5 5 5-5';

export const calendarIcon = 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4M17 3v4M3 10h18M8 15h.01M12 15h.01M16 15h.01';
export const clockIcon = 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2';
export const timeZoneIcon = 'M10 20a9 9 0 1 1 10-10M11 2C6 7 6 15 11 20M11 2q3 3 3.5 7M2 11h9M22 17a5 5 0 1 1-10 0 5 5 0 1 1 10 0M17 14.5V17l1.5 1';
