import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TumAetUiTableVirtualScrollComponent } from './tumaet-ui-table-virtual-scroll.component';

interface Row {
    name: string;
}

@Component({
    template: `
        <tumaet-ui-table-virtual-scroll
            [items]="items()"
            [itemSize]="size()"
            [rowTemplate]="rowTpl"
            [trackBy]="trackBy"
            [recycleRows]="recycle()"
            scrollHeight="20rem"
            minWidth="30rem"
            ariaDescribedBy="desc"
        >
            <div role="columnheader">Name</div>
        </tumaet-ui-table-virtual-scroll>
        <ng-template #rowTpl let-row let-index="index">
            <div role="cell">
                {{ index }}. {{ row.name }}
                @if (showNotes()) {
                    <input aria-label="Note" />
                }
                <button type="button" (click)="edited = row">Edit</button>
            </div>
        </ng-template>
    `,
    imports: [TumAetUiTableVirtualScrollComponent],
})
class HostComponent {
    edited?: Row;
    readonly recycle = signal(false);
    readonly showNotes = signal(false);
    readonly size = signal(40);
    readonly items = signal(Array.from({ length: 10_000 }, (_, i) => ({ name: `logger-${i}` })));
    readonly trackBy = vi.fn((_index: number, row: Row) => row.name);
}

describe('TumAetUiTableVirtualScrollComponent', () => {
    let fixture: ComponentFixture<HostComponent>;
    let table: HTMLElement;
    let viewport: HTMLElement;

    beforeEach(async () => {
        await TestBed.configureTestingModule({ imports: [HostComponent] }).compileComponents();
        fixture = TestBed.createComponent(HostComponent);
        fixture.detectChanges();
        table = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('[role="table"]')!;
        viewport = table.querySelector<HTMLElement>('[role="rowgroup"]')!;
    });

    function scrollToRow(index: number) {
        viewport.scrollTop = index * 40;
        viewport.dispatchEvent(new Event('scroll'));
        fixture.detectChanges();
    }

    it('rejects a zero row height before it can create an unbounded window', () => {
        fixture.componentInstance.size.set(0);
        expect(() => fixture.detectChanges()).toThrow(/itemSize/);
    });

    it('counts the projected header and all data rows while mounting only a window', () => {
        expect(viewport.style.height).toBe('20rem');
        expect(table.getAttribute('aria-describedby')).toBe('desc');
        expect(table.getAttribute('aria-rowcount')).toBe('10001');
        expect(table.querySelector('[role="columnheader"]')?.textContent).toBe('Name');
        expect(table.querySelector('[role="row"]')?.getAttribute('aria-rowindex')).toBe('1');
        const rows = viewport.querySelectorAll<HTMLElement>('[role="row"]');
        expect(rows.length).toBeLessThan(20);
        expect(rows[0].style.height).toBe('40px');
        expect(rows[0].getAttribute('aria-rowindex')).toBe('2');
        expect(rows[0].textContent).toContain('0. logger-0');
    });

    it('passes absolute indices to the template and trackBy and reuses keyed rows after a refresh', () => {
        scrollToRow(8000);
        const host = fixture.componentInstance;
        const row = viewport.querySelector('[aria-rowindex="8002"]');
        expect(row?.textContent).toContain('8000. logger-8000');
        expect(host.trackBy).toHaveBeenCalledWith(8000, host.items()[8000]);
        host.items.update((items) => items.map((item) => ({ ...item })));
        fixture.detectChanges();
        expect(viewport.querySelector('[aria-rowindex="8002"]')).toBe(row);
    });

    it('reuses the buffered window for short scrolls in either direction', () => {
        const { trackBy } = fixture.componentInstance;
        scrollToRow(500);
        const row = viewport.querySelector('[aria-rowindex="502"]');
        expect(row).toBeTruthy();
        trackBy.mockClear();
        scrollToRow(502);
        scrollToRow(499);
        expect(trackBy).not.toHaveBeenCalled();

        scrollToRow(504);
        expect(trackBy).toHaveBeenCalled();
        expect(viewport.querySelector('[aria-rowindex="502"]')).toBe(row);
    });

    it('keeps the same window and keys when focus moves between mounted rows', async () => {
        const { trackBy } = fixture.componentInstance;
        const buttons = viewport.querySelectorAll('button');
        trackBy.mockClear();
        buttons[0].focus();
        await fixture.whenStable();
        buttons[1].focus();
        await fixture.whenStable();
        expect(document.activeElement).toBe(buttons[1]);
        expect(trackBy).not.toHaveBeenCalled();
    });

    it('reuses the same controls after a full window jump and dispatches to the new record', () => {
        const host = fixture.componentInstance;
        host.recycle.set(true);
        scrollToRow(500);
        const buttons = new Set(viewport.querySelectorAll('button'));
        scrollToRow(8000);
        const current = viewport.querySelectorAll('button');
        expect(current).toHaveLength(buttons.size);
        for (const button of current) {
            expect(buttons.has(button)).toBe(true);
        }
        const row = viewport.querySelector<HTMLElement>('[aria-rowindex="8002"]')!;
        expect(row.textContent).toContain('8000. logger-8000');
        row.querySelector('button')!.click();
        expect(host.edited).toBe(host.items()[8000]);
        const action = row.querySelector('button');
        scrollToRow(7996);
        expect(viewport.querySelector('[aria-rowindex="8002"] button')).toBe(action);
    });

    it('does not transfer uncontrolled input values between records by default', () => {
        fixture.componentInstance.showNotes.set(true);
        scrollToRow(500);
        const input = viewport.querySelector('input')!;
        input.value = 'Private note';
        scrollToRow(8000);
        expect(input.isConnected).toBe(false);
        expect(Array.from(viewport.querySelectorAll('input')).every((field) => field.value === '')).toBe(true);
    });

    it.each([false, true])('retains the focused key through scrolling and reordering with recycleRows=%s', async (recycle) => {
        const host = fixture.componentInstance;
        host.recycle.set(recycle);
        fixture.detectChanges();
        const action = viewport.querySelector('button')!;
        action.focus();
        host.trackBy.mockClear();
        scrollToRow(8000);
        expect(host.trackBy.mock.calls.length).toBeLessThan(20);
        expect(document.activeElement).toBe(action);
        expect(viewport.querySelectorAll('[role="row"]').length).toBeLessThan(20);

        host.items.update((items) => items.map((item) => ({ ...item })));
        await fixture.whenStable();
        action.click();
        expect(host.edited).toBe(host.items()[0]);

        const refreshed = { ...host.items()[0] };
        host.items.update((items) => [...items.slice(1), refreshed]);
        await fixture.whenStable();
        expect(viewport.querySelector('[aria-rowindex="10001"] button')).toBe(action);
        expect(document.activeElement).toBe(action);
        expect(viewport.scrollTop).toBe(8000 * 40);
        action.click();
        expect(host.edited).toBe(refreshed);

        viewport.focus();
        await fixture.whenStable();
        expect(document.activeElement).toBe(viewport);
        expect(action.isConnected).toBe(false);
    });

    it.each([false, true])('returns focus to the viewport when the focused row disappears with recycleRows=%s', async (recycle) => {
        const host = fixture.componentInstance;
        host.recycle.set(recycle);
        fixture.detectChanges();
        viewport.querySelector('button')!.focus();
        host.items.update((items) => items.slice(1));
        await fixture.whenStable();
        expect(document.activeElement).toBe(viewport);
        viewport.querySelector('button')!.focus();
        host.items.set([]);
        await fixture.whenStable();
        expect(document.activeElement).toBe(viewport);
    });

    it('clamps a stale scroll offset immediately when the collection shrinks or empties', () => {
        scrollToRow(9999);
        const host = fixture.componentInstance;
        host.items.update((items) => items.slice(0, 40));
        fixture.detectChanges();
        expect(viewport.querySelector('[aria-rowindex="41"]')?.textContent).toContain('39. logger-39');
        host.items.set([]);
        fixture.detectChanges();
        expect(viewport.querySelector('[role="row"]')).toBeNull();
        expect(table.getAttribute('aria-rowcount')).toBe('1');
    });
});
