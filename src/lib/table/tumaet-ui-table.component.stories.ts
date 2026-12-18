import { argsToTemplate, componentWrapperDecorator, moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { computed, signal } from '@angular/core';
import { expect, fn, waitFor } from 'storybook/test';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiTableComponent } from './tumaet-ui-table.component';
import type { TumAetUiTableColumn, TumAetUiTableQueryEvent } from './tumaet-ui-table.types';

interface Participant {
    id: number;
    name: string;
    score: number;
    submission: { status: string };
}

const columns: TumAetUiTableColumn<Participant>[] = [
    { field: 'name', header: 'Participant', sort: true, width: '14rem' },
    { field: 'score', header: 'Score', sort: true },
    { accessor: (row) => row.submission.status, header: 'Status', hideBelow: 'sm' },
];

const rows: Participant[] = [
    { id: 1, name: 'Ada Lovelace', score: 98, submission: { status: 'Submitted' } },
    { id: 2, name: 'Grace Hopper', score: 94, submission: { status: 'Submitted' } },
    { id: 3, name: 'Margaret Hamilton', score: 91, submission: { status: 'In review' } },
    ...Array.from({ length: 20 }, (_, i) => ({
        id: i + 4,
        name: 'Participant ' + (i + 4),
        score: 60 + ((i * 13) % 40),
        submission: { status: i % 3 === 0 ? 'In review' : 'Submitted' },
    })),
];

// The host answers each request. Keeping the data in memory makes the example usable offline.
function createPage(participants: Participant[], pageSize: number, onRequest?: (event: TumAetUiTableQueryEvent) => void) {
    const query = signal<TumAetUiTableQueryEvent>({ pageIndex: 0, pageSize });
    const matches = computed(() => {
        const { searchTerm, sort } = query();
        const term = searchTerm?.toLowerCase() ?? '';
        const result = participants.filter((row) => row.name.toLowerCase().includes(term));
        if (sort) {
            const direction = sort.direction === 'asc' ? 1 : -1;
            result.sort((a, b) => direction * (sort.field === 'score' ? a.score - b.score : a.name.localeCompare(b.name)));
        }
        return result;
    });
    const pageRows = computed(() => {
        const { pageIndex, pageSize } = query();
        return matches().slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
    });
    return {
        matches,
        pageRows,
        request(event: TumAetUiTableQueryEvent) {
            query.set(event);
            onRequest?.(event);
        },
    };
}

const meta = preview.meta({
    title: 'Data Display/Table',
    component: TumAetUiTableComponent<Participant>,
    args: {
        columns,
        dataRequest: fn(),
        pageSize: 10,
        rows,
        striped: true,
        showSearch: true,
    },
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
    render: (args) => ({
        props: { ...args, ...createPage(args.rows ?? [], Number(args.pageSize), args.dataRequest) },
        template: `<tumaet-ui-table
            ${argsToTemplate(args, { exclude: ['rows', 'totalRecords', 'dataRequest', 'rowActions', 'rowHighlighted', 'trackBy'] })}
            [rows]="pageRows()" [totalRecords]="matches().length" (dataRequest)="request($event)" />`,
    }),
    argTypes: {
        rows: { control: false },
        columns: { control: false },
        pageSize: { control: 'select', options: [10, 20, 50] },
        dataRequest: { control: false },
        totalRecords: { control: false },
        initialSortField: { control: 'inline-radio', options: ['name', 'score'] },
        initialSortDirection: { control: 'inline-radio', options: ['asc', 'desc'] },
        rowActions: {
            control: false,
        },
        rowHighlighted: {
            control: false,
        },
        trackBy: {
            control: false,
        },
    },
});

/** Search for Ada or sort by score. The Status column uses an `accessor` to read each participant’s nested submission status. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiTableComponent, type TumAetUiTableColumn, type TumAetUiTableQueryEvent } from '@tumaet/ui-angular/table';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTableComponent],
    template:
        '<tumaet-ui-table [rows]="rows()" [columns]="columns" [totalRecords]="total()"' +
        ' [pageSize]="10" striped (dataRequest)="load($event)" />',
})
export class ExampleComponent {
    readonly participants = [
        { name: 'Ada Lovelace', score: 98, submission: { status: 'Submitted' } },
        { name: 'Grace Hopper', score: 94, submission: { status: 'Submitted' } },
        { name: 'Margaret Hamilton', score: 91, submission: { status: 'In review' } },
        ...Array.from({ length: 20 }, (_, i) => ({
            name: 'Participant ' + (i + 4),
            score: 60 + (i * 13) % 40,
            submission: { status: i % 3 === 0 ? 'In review' : 'Submitted' },
        })),
    ];
    readonly columns: TumAetUiTableColumn<(typeof this.participants)[number]>[] = [
        { field: 'name', header: 'Participant', sort: true, width: '14rem' },
        { field: 'score', header: 'Score', sort: true },
        { accessor: (row) => row.submission.status, header: 'Status', hideBelow: 'sm' },
    ];
    readonly rows = signal(this.participants.slice(0, 10));
    readonly total = signal(this.participants.length);

    load({ pageIndex, pageSize, sort, searchTerm }: TumAetUiTableQueryEvent): void {
        const term = searchTerm?.toLowerCase() ?? '';
        const result = this.participants.filter((row) => row.name.toLowerCase().includes(term));
        if (sort) {
            const direction = sort.direction === 'asc' ? 1 : -1;
            result.sort((a, b) => direction * (sort.field === 'score' ? a.score - b.score : a.name.localeCompare(b.name)));
        }
        this.total.set(result.length);
        this.rows.set(result.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize));
    }
}`,
            },
        },
    },
});

/** Pass an Inspect button template to `rowActions`. Mark “Clear selection” with `tumAetUiTableToolbar` to place it beside search. */
export const RowActions = meta.story({
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonDirective],
        }),
    ],
    render: (args) => ({
        props: {
            ...args,
            ...createPage(args.rows ?? [], Number(args.pageSize), args.dataRequest),
            selected: signal<Participant | undefined>(undefined),
            byId: (_index: number, row: Participant) => row.id,
        },
        template: `
            <tumaet-ui-table ${argsToTemplate(args, { exclude: ['rows', 'totalRecords', 'dataRequest', 'rowActions', 'rowHighlighted', 'trackBy'] })}
                [rows]="pageRows()" [totalRecords]="matches().length" (dataRequest)="request($event)" [rowActions]="actions" [trackBy]="byId">
                <button tumAetUiButton tumAetUiTableToolbar size="small" severity="secondary" variant="outlined" type="button" [disabled]="!selected()" (click)="selected.set(undefined)">Clear selection</button>
                <ng-template #actions let-participant>
                    <button tumAetUiButton size="small" type="button" (click)="selected.set(participant)" [attr.aria-label]="'Inspect ' + participant.name">Inspect</button>
                </ng-template>
            </tumaet-ui-table>
            <p role="status">@if (selected(); as row) { {{ row.name }} · {{ row.score }} points · {{ row.submission.status }} }</p>
        `,
    }),
});

/** Focus or tap the help icon for the score definition. The separate Score button sorts the column. */
export const HeaderHelp = meta.story({
    args: {
        columns: [columns[0], { ...columns[1], headerTooltip: 'Points earned out of 100' }, columns[2]],
    },
});

HeaderHelp.test('returns focus from help without changing the sort', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const score = canvas.getByRole('button', { name: 'Score' });
    const help = canvas.getByRole('button', { name: 'Points earned out of 100' });
    score.focus();
    await userEvent.tab();
    await expect(help).toHaveFocus();
    await waitFor(() => expect(canvas.getByRole('tooltip', { name: 'Points earned out of 100' })).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(canvas.queryByRole('tooltip')).toBeNull());
    await expect(help).toHaveFocus();
    await expect(canvas.getByRole('columnheader', { name: /Score/ })).toHaveAttribute('aria-sort', 'none');
});

/** Set `initialSortField` and `initialSortDirection` to request names in ascending order on the first load. */
export const InitiallySorted = meta.story({
    args: {
        initialSortDirection: 'asc',
        initialSortField: 'name',
    },
});

/** Set `loading` while the next page is pending. The table shows a spinner, disables paging and hides the empty message. */
export const Loading = meta.story({
    args: {
        loading: true,
    },
});

/** When a request finishes with no rows, `emptyMessage` supplies the text below the column headers. */
export const Empty = meta.story({
    args: {
        rows: [],
    },
});

/** Set `hideBelow` to `sm` on Status to keep just the participant and score columns on narrow screens. */
export const CompactViewport = meta.story({
    parameters: {
        viewport: {
            options: {
                compact: {
                    name: 'Compact',
                    styles: {
                        width: '360px',
                        height: '640px',
                    },
                },
            },
        },
    },
    globals: {
        viewport: {
            value: 'compact',
            isRotated: false,
        },
    },
});

/** Give the parent a fixed height and set `fill` to scroll the rows between the header and paginator. */
export const FixedHeight = meta.story({
    args: { fill: true },
    decorators: [componentWrapperDecorator((story) => `<div style="height: 20rem">${story}</div>`)],
});

FixedHeight.test('keeps the column headings visible while rows scroll', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const table = canvas.getByRole('table');
    const scroller = table.parentElement!;
    const header = canvas.getByRole('columnheader', { name: 'Participant' });
    const top = header.getBoundingClientRect().top;
    const first = canvas.getByRole('cell', { name: 'Ada Lovelace' });
    scroller.scrollTop = scroller.scrollHeight;
    await expect(first.getBoundingClientRect().top).toBeLessThan(top);
    await expect(header.getBoundingClientRect().top).toBeCloseTo(top);
    scroller.scrollTop = 0;
});

Default.test('starts a new search on the first page', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Next page' }));
    await expect(await canvas.findByRole('cell', { name: 'Participant 11' })).toBeVisible();
    await userEvent.type(canvas.getByRole('searchbox', { name: 'Search' }), 'Ada');
    await waitFor(async () => {
        await expect(args.dataRequest).toHaveBeenLastCalledWith(expect.objectContaining({ pageIndex: 0, searchTerm: 'Ada' }));
        await expect(canvas.getByRole('cell', { name: 'Ada Lovelace' })).toBeVisible();
        await expect(canvas.queryByRole('cell', { name: 'Grace Hopper' })).not.toBeInTheDocument();
        await expect(canvas.getByRole('button', { name: 'Next page' })).toBeDisabled();
    });
});
