import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { By } from '@angular/platform-browser';
import { TumAetUiTableComponent } from './tumaet-ui-table.component';
import { TumAetUiTableColumn } from './tumaet-ui-table.types';

interface Row {
    name: string;
    count: number;
}

const COLUMNS: TumAetUiTableColumn<Row>[] = [
    { field: 'name', headerKey: 'test.name', sort: true, width: '200px' },
    { field: 'count', header: 'Count', sort: false },
];
const ROWS: Row[] = [
    { name: 'Alpha', count: 3 },
    { name: 'Beta', count: 7 },
];

@Component({
    imports: [TumAetUiTableComponent],
    template: `
        <ng-template #count let-cell> {{ cell.rowIndex }} {{ cell.col.header }} {{ cell.data.name }} {{ cell.value }} </ng-template>
        <ng-template #actions let-row>
            <button type="button" (click)="edited = row">Edit {{ row.name }}</button>
        </ng-template>
        <tumaet-ui-table
            [columns]="[
                { field: 'name', header: 'Name' },
                { field: 'count', header: 'Count', accessor: formatCount, templateRef: count },
            ]"
            [rows]="rows()"
            [totalRecords]="rows().length"
            [trackBy]="byName"
            [rowActions]="actions"
        />
    `,
})
class ActionsHostComponent {
    readonly rows = signal(ROWS);
    readonly formatCount = (row: Row) => `${row.count} items`;
    readonly byName = (_index: number, row: Row) => row.name;
    edited?: Row;
}

describe('TumAetUiTableComponent', () => {
    let component: TumAetUiTableComponent<Row>;
    let fixture: ComponentFixture<TumAetUiTableComponent<Row>>;

    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [TumAetUiTableComponent, ActionsHostComponent],
        }).compileComponents();
        fixture = TestBed.createComponent<TumAetUiTableComponent<Row>>(TumAetUiTableComponent);
        component = fixture.componentInstance;
        fixture.componentRef.setInput('columns', COLUMNS);
        fixture.componentRef.setInput('rows', ROWS);
        fixture.componentRef.setInput('totalRecords', 2);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    function headerCells(): HTMLElement[] {
        return fixture.debugElement.queryAll(By.css('thead th[scope="col"]')).map((d) => d.nativeElement);
    }
    function dataCells(): HTMLElement[] {
        return fixture.debugElement.queryAll(By.css('tbody td')).map((d) => d.nativeElement);
    }

    it('renders one header per column and reads literal field names', async () => {
        const rows = [
            { name: 'Alpha', 'stats.count': 3, stats: { count: 99 } },
            { name: 'Beta', stats: { count: 7 } },
        ];
        const columns: TumAetUiTableColumn<(typeof rows)[number]>[] = [
            { field: 'name', header: 'Name', width: '200px' },
            { field: 'stats.count', header: 'Count' },
        ];
        fixture.componentRef.setInput('columns', columns);
        fixture.componentRef.setInput('rows', rows);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(headerCells().length).toBe(2);
        expect(headerCells()[0].style.minWidth).toBe('200px');
        expect(dataCells().map((cell) => cell.textContent.trim())).toEqual(['Alpha', '3', 'Beta', '']);
    });

    it('uses the accessor for display and the exact field for initial and toggled sorting', async () => {
        const columns: TumAetUiTableColumn<Row>[] = [
            { header: 'Label', accessor: (row) => row.name.toUpperCase() },
            { field: 'stats.count', header: 'Count', accessor: (row) => row.count, sort: true },
            { field: 'name', header: 'Alias', accessor: () => undefined },
        ];
        fixture.componentRef.setInput('columns', columns);
        fixture.componentRef.setInput('initialSortField', 'stats.count');
        const spy = vi.spyOn(component.dataRequest, 'emit');
        await fixture.whenStable();

        expect(dataCells().map((cell) => cell.textContent.trim())).toEqual(['ALPHA', '3', '', 'BETA', '7', '']);
        expect(headerCells()[0].querySelector('button')).toBeNull();
        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ sort: { field: 'stats.count', direction: 'asc' } }));
        expect(headerCells()[1].getAttribute('aria-sort')).toBe('ascending');
        headerCells()[1].querySelector('button')!.click();
        await fixture.whenStable();
        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ sort: { field: 'stats.count', direction: 'desc' } }));
        expect(headerCells()[1].getAttribute('aria-sort')).toBe('descending');
    });

    it('marks only the rows the highlight predicate accepts', async () => {
        fixture.componentRef.setInput('rowHighlighted', (row: Row) => row.name === 'Beta');
        fixture.detectChanges();
        await fixture.whenStable();
        const highlighted = fixture.debugElement.queryAll(By.css('tbody tr')).map((d) => (d.nativeElement as HTMLElement).classList.contains('tumaet-ui-table-row-highlighted'));
        expect(highlighted).toEqual([false, true]);
    });

    it('marks no row when no highlight predicate is given', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        const rows = fixture.debugElement.queryAll(By.css('tbody tr'));
        expect(rows.every((d) => !(d.nativeElement as HTMLElement).classList.contains('tumaet-ui-table-row-highlighted'))).toBe(true);
    });

    it('announces the table frame as busy while loading', () => {
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        expect(fixture.debugElement.query(By.css('tumaet-ui-table-layout')).nativeElement.getAttribute('aria-busy')).toBe('true');
    });

    it('emits one initial dataRequest after first render with defaults', async () => {
        const spy = vi.spyOn(component.dataRequest, 'emit');
        fixture.detectChanges();
        await fixture.whenStable();
        expect(spy).toHaveBeenCalledTimes(1);
        expect(spy).toHaveBeenCalledWith(expect.objectContaining({ pageIndex: 0, pageSize: 50 }));
    });

    it('emits sort on a sortable header click and toggles asc/desc with aria-sort', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        const spy = vi.spyOn(component.dataRequest, 'emit');
        const sortButton: HTMLButtonElement = headerCells()[0].querySelector('button')!;
        sortButton.click();
        fixture.detectChanges();
        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ sort: { field: 'name', direction: 'asc' }, pageIndex: 0 }));
        expect(headerCells()[0].getAttribute('aria-sort')).toBe('ascending');
        sortButton.click();
        fixture.detectChanges();
        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ sort: { field: 'name', direction: 'desc' } }));
        expect(headerCells()[0].getAttribute('aria-sort')).toBe('descending');
    });

    it('exposes aria-sort="none" on a sortable-but-unsorted column (announced as sortable) and none on a non-sortable one', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        expect(headerCells()[0].getAttribute('aria-sort')).toBe('none');
        expect(headerCells()[1].getAttribute('aria-sort')).toBeNull();
    });

    it('debounces the global search and resets the page', async () => {
        vi.useFakeTimers();
        fixture.detectChanges();
        const spy = vi.spyOn(component.dataRequest, 'emit');
        const search: HTMLInputElement = fixture.debugElement.query(By.css('input[type="search"]')).nativeElement;
        search.value = 'alp';
        search.dispatchEvent(new Event('input'));
        expect(spy).not.toHaveBeenCalled();
        vi.advanceTimersByTime(300);
        expect(spy).toHaveBeenCalledWith(expect.objectContaining({ searchTerm: 'alp', pageIndex: 0 }));
        vi.useRealTimers();
    });

    it('renders an actions column with the provided template when rowActions is set', async () => {
        const host = TestBed.createComponent(ActionsHostComponent);
        host.detectChanges();
        await host.whenStable();
        host.detectChanges();
        const headers = host.debugElement.queryAll(By.css('thead th[scope="col"]'));
        expect(headers.length).toBe(3);
        expect(headers.at(-1)?.nativeElement.textContent.trim()).toBe('Actions');
        const actions = host.debugElement.queryAll(By.css('tbody td button'));
        expect(actions.length).toBe(2);
        expect(actions[0].nativeElement.textContent).toContain('Edit Alpha');
    });

    it('keeps focus and updates template values, indices and action targets when refreshed rows change order', async () => {
        const host = TestBed.createComponent(ActionsHostComponent);
        await host.whenStable();
        const body = (host.nativeElement as HTMLElement).querySelector('tbody')!;
        const action = body.rows[1].querySelector('button')!;
        action.focus();
        const updated = { name: 'Beta', count: 42 };
        host.componentInstance.rows.set([updated, { ...ROWS[0] }]);
        await host.whenStable();

        expect(body.rows[0].cells[1].textContent.trim()).toBe('0 Count Beta 42 items');
        expect(body.rows[1].cells[1].textContent.trim()).toBe('1 Count Alpha 3 items');
        expect(body.rows[0].querySelector('button')).toBe(action);
        expect(document.activeElement).toBe(action);
        action.click();
        expect(host.componentInstance.edited).toBe(updated);
    });

    it('returns focus to the table when the focused row disappears', async () => {
        const host = TestBed.createComponent(ActionsHostComponent);
        await host.whenStable();
        const body = (host.nativeElement as HTMLElement).querySelector('tbody')!;
        body.rows[0].querySelector('button')!.focus();
        host.componentInstance.rows.set([ROWS[1]]);
        await host.whenStable();

        expect(body.rows[0].querySelector('button')!.textContent).toContain('Edit Beta');
        expect(document.activeElement).toBe(body.closest('table'));
    });

    it('leaves focus with the search field when the reader moves there during a refresh', async () => {
        const host = TestBed.createComponent(ActionsHostComponent);
        await host.whenStable();
        const table = host.nativeElement as HTMLElement;
        const search = table.querySelector('input')!;
        table.querySelector<HTMLButtonElement>('tbody button')!.focus();
        host.componentInstance.rows.set([]);
        search.focus();
        await host.whenStable();

        expect(document.activeElement).toBe(search);
    });

    it('keeps headers and data aligned when columns move and refresh', async () => {
        await fixture.whenStable();
        fixture.componentRef.setInput('columns', [COLUMNS[1], COLUMNS[0]]);
        await fixture.whenStable();
        const sort = headerCells()[1].querySelector('button')!;
        sort.focus();
        fixture.componentRef.setInput('columns', [{ field: 'name', header: 'User', sort: true }, COLUMNS[1]]);
        await fixture.whenStable();

        expect(headerCells().map((cell) => cell.textContent.trim())).toEqual(['User', 'Count']);
        expect(dataCells().map((cell) => cell.textContent.trim())).toEqual(['Alpha', '3', 'Beta', '7']);
        expect(headerCells()[0].querySelector('button')).toBe(sort);
        expect(document.activeElement).toBe(sort);
    });

    it('renders no actions column when rowActions is unset', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        expect(headerCells().length).toBe(2);
    });

    it('shows the empty state with the empty message when there are no rows', async () => {
        fixture.componentRef.setInput('rows', []);
        fixture.componentRef.setInput('emptyMessage', 'tumAetUi.table.noResults');
        fixture.detectChanges();
        await fixture.whenStable();

        const empty = fixture.debugElement.query(By.css('[data-testid="table-empty"]'));
        expect(empty).toBeTruthy();
        expect(empty.nativeElement.textContent).toContain('No results found');
        expect(empty.nativeElement.querySelector('.tumaet-ui-empty-state-actions')).toBeNull();
    });

    it('does not show the empty state while rows exist or while loading', async () => {
        fixture.detectChanges();
        await fixture.whenStable();
        expect(fixture.debugElement.query(By.css('[data-testid="table-empty"]'))).toBeNull();

        fixture.componentRef.setInput('rows', []);
        fixture.componentRef.setInput('loading', true);
        fixture.detectChanges();
        expect(fixture.debugElement.query(By.css('[data-testid="table-empty"]'))).toBeNull();
    });

    it('emits dataRequest with the next page index when the paginator advances', async () => {
        fixture.componentRef.setInput('totalRecords', 130);
        fixture.detectChanges();
        await fixture.whenStable();
        const spy = vi.spyOn(component.dataRequest, 'emit');
        const next: HTMLButtonElement = fixture.debugElement.query(By.css('button[aria-label="Next page"]')).nativeElement;
        next.click();
        fixture.detectChanges();
        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ pageIndex: 1, pageSize: 50 }));
    });

    it('clamps to the last valid page and re-emits when totalRecords shrinks below the current page', async () => {
        fixture.componentRef.setInput('totalRecords', 130);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.debugElement.query(By.css('button[aria-label="Last page"]')).nativeElement.click();
        fixture.detectChanges();
        const spy = vi.spyOn(component.dataRequest, 'emit');
        fixture.componentRef.setInput('totalRecords', 30);
        fixture.detectChanges();
        await fixture.whenStable();
        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ pageIndex: 0, pageSize: 50 }));
    });

    it('returns to the first page and re-emits when the consumer calls resetPage', async () => {
        fixture.componentRef.setInput('totalRecords', 130);
        fixture.detectChanges();
        await fixture.whenStable();
        fixture.debugElement.query(By.css('button[aria-label="Last page"]')).nativeElement.click();
        fixture.detectChanges();
        const spy = vi.spyOn(component.dataRequest, 'emit');

        component.resetPage();

        expect(spy).toHaveBeenLastCalledWith(expect.objectContaining({ pageIndex: 0, pageSize: 50 }));
    });

    it('renders a help control named by the header tooltip only for columns that declare one', async () => {
        fixture.componentRef.setInput('columns', [{ ...COLUMNS[0], headerTooltip: 'How this column is measured' }, COLUMNS[1]]);
        fixture.detectChanges();
        await fixture.whenStable();
        const [name, count] = headerCells();
        const help = name.querySelector('button[aria-labelledby]');
        const tooltip = document.getElementById(help!.getAttribute('aria-labelledby')!);
        expect(tooltip?.textContent).toBe('How this column is measured');
        expect(tooltip?.getAttribute('role')).toBe('tooltip');
        expect(count.querySelector('button')).toBeNull();
    });

    it('does not re-emit when resetPage is called while already on the first page', async () => {
        fixture.componentRef.setInput('totalRecords', 130);
        fixture.detectChanges();
        await fixture.whenStable();
        const spy = vi.spyOn(component.dataRequest, 'emit');

        component.resetPage();

        expect(spy).not.toHaveBeenCalled();
    });
});
