import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { computed, signal } from '@angular/core';
import { expect, fn, waitFor } from 'storybook/test';
import { TumAetUiTableSortableColumnComponent } from './tumaet-ui-table-sortable-column.component';
import { TumAetUiTableDirective, TumAetUiTableSortEvent } from './tumaet-ui-table.directive';

const participants = [
    { name: 'Ada Lovelace', score: 98, status: 'Submitted' },
    { name: 'Grace Hopper', score: 94, status: 'Submitted' },
    { name: 'Margaret Hamilton', score: 91, status: 'In review' },
];

const meta = preview.meta({
    title: 'Data Display/Native Table',
    component: TumAetUiTableDirective,
    subcomponents: {
        SortableColumn: TumAetUiTableSortableColumnComponent,
    },
    argTypes: {
        sortChange: { control: false },
        sortField: { control: 'inline-radio', options: ['name', 'score'] },
        defaultSortOrder: { control: { type: 'inline-radio', labels: { 1: 'Ascending', '-1': 'Descending' } }, options: [1, -1] },
        size: {
            control: 'inline-radio',
            options: ['small', 'normal', 'large'],
        },
        sortOrder: {
            control: { type: 'inline-radio', labels: { 0: 'Unsorted', 1: 'Ascending', '-1': 'Descending' } },
            options: [0, 1, -1],
        },
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiTableSortableColumnComponent],
        }),
    ],
    args: {
        rowHover: true,
        size: 'normal',
        sortChange: fn(),
        sortField: 'name',
        sortOrder: 1,
        striped: true,
    },
    render: (args) => {
        const sort = signal<TumAetUiTableSortEvent>({ field: args.sortField ?? 'name', order: Number(args.sortOrder ?? 1) });
        const ordered = computed(() => {
            const { field, order } = sort();
            return [...participants].sort((a, b) => order * (field === 'score' ? a.score - b.score : a.name.localeCompare(b.name)));
        });
        return {
            props: {
                ...args,
                sort,
                ordered,
                handleSort: (event: TumAetUiTableSortEvent) => {
                    sort.set(event);
                    args.sortChange?.(event);
                },
            },
            template: `
                <table
                    tumAetUiTable
                    ${argsToTemplate(args, { exclude: ['sortChange', 'sortField', 'sortOrder'] })}
                    aria-label="Participant scores"
                    [sortField]="sort().field"
                    [sortOrder]="sort().order"
                    (sortChange)="handleSort($event)"
                >
                    <thead>
                        <tr>
                            <th tumAetUiSortableColumn="name">Participant</th>
                            <th tumAetUiSortableColumn="score">Score</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        @for (participant of ordered(); track participant.name) {
                            <tr><td>{{ participant.name }}</td><td>{{ participant.score }}</td><td>{{ participant.status }}</td></tr>
                        }
                    </tbody>
                </table>
            `,
        };
    },
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
});

/** Select Participant or Score to sort, then select it again to reverse the order. The example reorders its rows on `sortChange`. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, computed, signal } from '@angular/core';
import { TumAetUiTableDirective, TumAetUiTableSortableColumnComponent, type TumAetUiTableSortEvent } from '@tumaet/ui-angular/table-directive';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTableDirective, TumAetUiTableSortableColumnComponent],
    template:
        '<table tumAetUiTable striped rowHover aria-label="Participant scores"' +
        ' [sortField]="sort().field" [sortOrder]="sort().order" (sortChange)="sort.set($event)">' +
        '<thead><tr><th tumAetUiSortableColumn="name">Participant</th>' +
        '<th tumAetUiSortableColumn="score">Score</th><th>Status</th></tr></thead>' +
        '<tbody>@for (row of ordered(); track row.name) {' +
        '<tr><td>{{ row.name }}</td><td>{{ row.score }}</td><td>{{ row.status }}</td></tr>' +
        '}</tbody>' +
        '</table>',
})
export class ExampleComponent {
    readonly participants = [
        { name: 'Ada Lovelace', score: 98, status: 'Submitted' },
        { name: 'Grace Hopper', score: 94, status: 'Submitted' },
        { name: 'Margaret Hamilton', score: 91, status: 'In review' },
    ];
    readonly sort = signal<TumAetUiTableSortEvent>({ field: 'name', order: 1 });
    readonly ordered = computed(() => {
        const { field, order } = this.sort();
        return [...this.participants].sort((a, b) =>
            order * (field === 'score' ? a.score - b.score : a.name.localeCompare(b.name))
        );
    });
}`,
            },
        },
    },
});

Default.test('announces the active sort direction on the header', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const participantHeader = canvas.getByRole('columnheader', { name: /Participant/ });
    await expect(participantHeader).toHaveAttribute('aria-sort', 'ascending');
});

/** With `sortOrder` at zero, even the active column starts in `defaultSortOrder`. Here the first selection sorts descending. */
export const Unsorted = meta.story({
    args: { sortOrder: 0, defaultSortOrder: -1 },
});

export const SortByKeyboard = meta.story({
    args: { sortOrder: 0, defaultSortOrder: -1 },
    tags: ['!dev', '!autodocs', '!manifest'],
    play: async ({ args, canvas, userEvent }) => {
        await userEvent.tab();
        const button = canvas.getByRole('button', { name: 'Participant' });
        await expect(button).toHaveFocus();
        const header = canvas.getByRole('columnheader', { name: 'Participant' });
        await expect(header).toHaveAttribute('aria-sort', 'none');
        await userEvent.keyboard('{Enter}');
        await expect(args.sortChange).toHaveBeenCalledWith({ field: 'name', order: -1 });
        await waitFor(async () => {
            await expect(header).toHaveAttribute('aria-sort', 'descending');
            await expect(canvas.getAllByRole('row')[1]).toHaveTextContent('Margaret Hamilton');
        });
        await expect(button).toHaveFocus();
        await userEvent.keyboard(' ');
        await expect(args.sortChange).toHaveBeenCalledTimes(2);
        await expect(args.sortChange).toHaveBeenLastCalledWith({ field: 'name', order: 1 });
        await waitFor(async () => {
            await expect(header).toHaveAttribute('aria-sort', 'ascending');
            await expect(canvas.getAllByRole('row')[1]).toHaveTextContent('Ada Lovelace');
        });
        await expect(button).toHaveFocus();
    },
});
