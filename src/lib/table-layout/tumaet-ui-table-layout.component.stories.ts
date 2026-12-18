import { expect, waitFor } from 'storybook/test';
import { ChangeDetectionStrategy, Component, computed, input, linkedSignal, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';
import { TumAetUiPaginatorComponent } from '../paginator/tumaet-ui-paginator.component';
import { TumAetUiTableSortableColumnComponent } from '../table-directive/tumaet-ui-table-sortable-column.component';
import { TumAetUiTableDirective, TumAetUiTableSortEvent } from '../table-directive/tumaet-ui-table.directive';
import { TumAetUiTableEmptyLayoutActionsDirective } from './tumaet-ui-table-empty-layout-actions.directive';
import { TumAetUiTableLayoutComponent } from './tumaet-ui-table-layout.component';

interface ExampleUser {
    id: number;
    login: string;
    name: string;
    email: string;
    language: string;
    created: string;
}

const NAMES = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Edsger Dijkstra', 'Barbara Liskov', 'Donald Knuth', 'Margaret Hamilton', 'Linus Torvalds'];
const TOTAL_USERS = 1284;

const USERS: ExampleUser[] = Array.from({ length: TOTAL_USERS }, (_, index) => {
    const name = NAMES[index % NAMES.length];
    const login = `${name.split(' ')[1].toLowerCase().slice(0, 7)}${index}`;
    return {
        id: 1000 + index,
        login,
        name,
        email: `${login}@example.org`,
        language: index % 5 === 0 ? 'de' : 'en',
        created: new Date(Date.UTC(2024, 8, 1 + ((index * 3) % 400))).toISOString().slice(0, 10),
    };
});

/**
 * The reference page of the data table design: a list with search, actions, sortable columns and paging. Applications
 * build the same structure around their own data. Everything outside the body stays in view while the rows scroll.
 */
@Component({
    selector: 'tumaet-ui-table-layout-example',
    imports: [
        TumAetUiButtonDirective,
        TumAetUiInputDirective,
        TumAetUiPaginatorComponent,
        TumAetUiTableDirective,
        TumAetUiTableSortableColumnComponent,
        TumAetUiTableEmptyLayoutActionsDirective,
        TumAetUiTableLayoutComponent,
    ],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <div style="display: flex; flex-direction: column; height: 520px">
            <tumaet-ui-table-layout
                [loading]="loading()"
                [empty]="!loading() && filtered().length === 0"
                [emptyTitle]="users().length ? 'No matching users' : 'No users yet'"
                [emptyDescription]="users().length ? 'Try another name, login or email address.' : 'Load sample users to explore this table.'"
                fill
            >
                <div tumAetUiTableToolbar style="display: flex; flex: 1; min-width: 0; align-items: center; gap: 0.5rem">
                    <input
                        tumAetUiInput
                        tumAetUiInputSize="small"
                        #search
                        type="search"
                        [value]="query()"
                        [disabled]="loading()"
                        (input)="onSearch(search.value)"
                        placeholder="Search users"
                        aria-label="Search users"
                        style="flex: 1; min-width: 4rem; max-width: 18rem"
                    />
                    <span style="flex: 1"></span>
                    <button
                        tumAetUiButton
                        type="button"
                        size="small"
                        severity="secondary"
                        variant="outlined"
                        aria-label="German speakers only"
                        [attr.aria-pressed]="germanOnly()"
                        [disabled]="loading()"
                        (click)="toggleLanguage()"
                    >
                        <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                            <path d="M3 6h18M6 12h12M9 18h6" />
                        </svg>
                        @if (!compact()) {
                            <span>German speakers only</span>
                        }
                    </button>
                </div>

                <table tumAetUiTable aria-label="Users" size="small" [sortField]="sortField()" [sortOrder]="sortOrder()" (sortChange)="onSort($event)" style="min-width: 44rem">
                    <thead>
                        <tr>
                            <th tumAetUiSortableColumn="id">ID</th>
                            <th tumAetUiSortableColumn="login">Login</th>
                            <th tumAetUiSortableColumn="name">Name</th>
                            <th tumAetUiSortableColumn="email">Email</th>
                            <th tumAetUiSortableColumn="language">Language</th>
                            <th tumAetUiSortableColumn="created">Created</th>
                        </tr>
                    </thead>
                    <tbody>
                        @for (user of pageRows(); track user.id) {
                            <tr style="white-space: nowrap">
                                <td>{{ user.id }}</td>
                                <td>{{ user.login }}</td>
                                <td>{{ user.name }}</td>
                                <td>{{ user.email }}</td>
                                <td>{{ user.language }}</td>
                                <td>{{ user.created }}</td>
                            </tr>
                        }
                    </tbody>
                </table>

                <button tumAetUiButton tumAetUiTableEmptyLayoutActions type="button" size="small" severity="secondary" variant="outlined" (click)="reset(); search.focus()">
                    {{ users().length ? 'Clear filters' : 'Load sample users' }}
                </button>

                <tumaet-ui-paginator
                    tumAetUiTableFooter
                    [page]="page()"
                    [pageSize]="pageSize()"
                    [totalRecords]="filtered().length"
                    [disabled]="loading()"
                    (pageChange)="page.set($event)"
                    (pageSizeChange)="onPageSizeChange($event)"
                />
            </tumaet-ui-table-layout>
        </div>
    `,
})
class TableLayoutExampleComponent {
    /** Dims the body with a spinner while rows load. */
    readonly loading = input(false);
    /** Show the filter icon without its visible label. */
    readonly compact = input(false);
    /** No rows: shows the empty state under the column header. */
    readonly empty = input(false);

    protected readonly users = linkedSignal(() => (this.empty() ? [] : USERS));
    protected readonly query = signal('');
    protected readonly germanOnly = signal(false);
    protected readonly filtered = computed(() => {
        const term = this.query().trim().toLowerCase();
        const germanOnly = this.germanOnly();
        return this.users().filter((user) => (!germanOnly || user.language === 'de') && [user.name, user.login, user.email].some((value) => value.toLowerCase().includes(term)));
    });

    protected readonly page = signal(0);
    protected readonly pageSize = signal(50);
    protected readonly sortField = signal<keyof ExampleUser>('id');
    protected readonly sortOrder = signal(1);

    protected readonly pageRows = computed(() => {
        const field = this.sortField();
        const order = this.sortOrder();
        const sorted = [...this.filtered()].sort((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0) * order);
        return sorted.slice(this.page() * this.pageSize(), (this.page() + 1) * this.pageSize());
    });

    protected onSearch(term: string): void {
        this.query.set(term);
        this.page.set(0);
    }

    protected toggleLanguage(): void {
        this.germanOnly.update((selected) => !selected);
        this.page.set(0);
    }

    protected reset(): void {
        this.users.set(USERS);
        this.germanOnly.set(false);
        this.onSearch('');
    }

    protected onSort(event: TumAetUiTableSortEvent): void {
        this.sortField.set(event.field as keyof ExampleUser);
        this.sortOrder.set(event.order);
        this.page.set(0);
    }

    protected onPageSizeChange(size: number): void {
        this.pageSize.set(size);
        this.page.set(0);
    }
}

const meta = preview.type<{ args: { compact: boolean; width: string } }>().meta({
    title: 'Data Display/Table Layout',
    component: TumAetUiTableLayoutComponent,
    subcomponents: {
        EmptyLayoutActions: TumAetUiTableEmptyLayoutActionsDirective,
    },
    decorators: [moduleMetadata({ imports: [TableLayoutExampleComponent] })],
    args: { loading: false, compact: false, empty: false, width: '100%' },
    argTypes: {
        loading: { control: 'boolean' },
        compact: { control: 'boolean', description: 'Hide the filter button text while keeping the search field visible.' },
        empty: { control: 'boolean' },
        width: { control: 'text', description: 'Container width as a CSS length or percentage.' },
        fill: { control: false },
        striped: { control: false },
        emptyTitle: { control: false },
        emptyDescription: { control: false },
    },
    render: (args) => ({
        props: args,
        template: `<div [style.width]="width" style="max-width: 100%"><tumaet-ui-table-layout-example [loading]="loading" [compact]="compact" [empty]="empty" /></div>`,
    }),
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
});

/** Search by name, login or email. The toolbar, column headers and footer stay in view as you scroll through results. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, computed, linkedSignal, signal } from '@angular/core';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';
import { TumAetUiPaginatorComponent } from '@tumaet/ui-angular/paginator';
import { TumAetUiTableDirective } from '@tumaet/ui-angular/table-directive';
import { TumAetUiTableLayoutComponent } from '@tumaet/ui-angular/table-layout';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTableLayoutComponent, TumAetUiInputDirective, TumAetUiTableDirective, TumAetUiPaginatorComponent],
    template:
        '<tumaet-ui-table-layout [empty]="filtered().length === 0" emptyTitle="No matching users">' +
        '<input tumAetUiTableToolbar tumAetUiInput #search type="search" aria-label="Search users"' +
        ' (input)="query.set(search.value)" />' +
        '<table tumAetUiTable aria-label="Users" size="small">' +
        '<thead><tr><th>Name</th><th>Email</th></tr></thead>' +
        '<tbody>@for (user of pageRows(); track user.email) {' +
        '<tr><td>{{ user.name }}</td><td>{{ user.email }}</td></tr>' +
        '}</tbody>' +
        '</table>' +
        '<tumaet-ui-paginator tumAetUiTableFooter [page]="page()" [pageSize]="10" [showRowsPerPage]="false"' +
        ' [totalRecords]="filtered().length" (pageChange)="page.set($event)" />' +
        '</tumaet-ui-table-layout>',
})
export class ExampleComponent {
    readonly users = Array.from({ length: 50 }, (_, i) => ({
        name: 'Participant ' + (i + 1),
        email: 'participant' + (i + 1) + '@example.org',
    }));
    readonly query = signal('');
    readonly filtered = computed(() => {
        const term = this.query().trim().toLowerCase();
        return this.users.filter((user) => user.name.toLowerCase().includes(term) || user.email.includes(term));
    });
    readonly page = linkedSignal({ source: this.filtered, computation: () => 0 });
    readonly pageRows = computed(() => this.filtered().slice(this.page() * 10, (this.page() + 1) * 10));
}`,
            },
        },
    },
});

/** At 390px the paginator shows the total and the current page out of all pages. The filter keeps its accessible name when its text is hidden. */
export const Phone = meta.story({ args: { compact: true, width: '390px' } });

/** The layout marks the table busy and dims the rows. The example also disables search, filtering and paging until the data arrives. */
export const Loading = meta.story({ args: { loading: true } });

/** Choose “Load sample users” to populate the table. If a later search has no matches, the same area offers “Clear filters”. */
export const Empty = meta.story({ args: { empty: true } });

export const RecoverFromEmptySearch = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    play: async ({ canvas, userEvent }) => {
        const search = canvas.getByRole('searchbox', { name: 'Search users' });
        await userEvent.type(search, 'zzz');
        const clear = await canvas.findByRole('button', { name: 'Clear filters' });
        await expect(canvas.getByRole('button', { name: 'Next page' })).toBeDisabled();
        await userEvent.click(clear);
        await waitFor(async () => {
            await expect(search).toHaveValue('');
            await expect(search).toHaveFocus();
            await expect(canvas.getByRole('cell', { name: 'lovelac0' })).toBeVisible();
        });
    },
});
