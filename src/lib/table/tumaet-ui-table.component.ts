import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    Injector,
    TemplateRef,
    TrackByFunction,
    afterNextRender,
    booleanAttribute,
    computed,
    effect,
    inject,
    input,
    numberAttribute,
    output,
    signal,
    untracked,
    viewChild,
} from '@angular/core';
import { get } from 'lodash-es';
import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import { faCircleQuestion, faMagnifyingGlass, faSort, faSortDown, faSortUp } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiPaginatorComponent } from '../paginator/tumaet-ui-paginator.component';
import { CellRendererParams, ColumnDef, TumAetUiSortDirection, TumAetUiSortState, TumAetUiTableQueryEvent } from './tumaet-ui-table.types';
import { TumAetUiTableLayoutComponent } from '../table-layout/tumaet-ui-table-layout.component';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/angular/tooltip';

const SEARCH_DEBOUNCE_MS = 300;

const HIDE_BELOW_CLASSES: Record<NonNullable<ColumnDef<unknown>['hideBelow']>, string> = {
    sm: 'tumaet:hidden tumaet:sm:table-cell',
    md: 'tumaet:hidden tumaet:md:table-cell',
    lg: 'tumaet:hidden tumaet:lg:table-cell',
    xl: 'tumaet:hidden tumaet:xl:table-cell',
    '2xl': 'tumaet:hidden tumaet:2xl:table-cell',
};

/**
 * Display one server-provided page at a time with search, sortable headers and a paginator in a `tumaet-ui-table-layout`.
 * Choose `table[tumAetUiTable]` when you need to write the table markup yourself.
 *
 * Respond to `dataRequest` with the requested page of `rows` and the matching `totalRecords` count. The table never sorts,
 * filters or pages `rows` itself.
 *
 * Project extra controls beside the search field with `[tumAetUiTableToolbar]`.
 */
@Component({
    selector: 'tumaet-ui-table',
    templateUrl: './tumaet-ui-table.component.html',
    styleUrl: './tumaet-ui-table.component.css',
    imports: [NgTemplateOutlet, FaIconComponent, TumAetUiTranslatePipe, TumAetUiPaginatorComponent, TumAetUiTableLayoutComponent, Tooltip, TooltipContent, TooltipTrigger],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiTableComponent<T> {
    private readonly destroyRef = inject(DestroyRef);
    /** Columns displayed in declaration order. Nested field paths use lodash path syntax. */
    readonly columns = input.required<ColumnDef<T>[]>();
    /** Rows for the current page. Sorting and filtering are not applied locally. */
    readonly rows = input.required<T[]>();
    /** Number of records matching the query on the server. When it shrinks below the current page, the table requests the last page. */
    readonly totalRecords = input(0, { transform: numberAttribute });
    /** Shows a spinner over the rows, disables the paginator and holds back the empty message while a request is pending. */
    readonly loading = input(false, { transform: booleanAttribute });
    /** Optional action template receiving the row as its implicit value. */
    readonly rowActions = input<TemplateRef<{ $implicit: T }> | undefined>(undefined);
    /** Predicate identifying rows to highlight. */
    readonly rowHighlighted = input<((row: T) => boolean) | undefined>(undefined);

    /** Identifies each row by a stable, unique key across page refreshes. Defaults to the row itself. */
    readonly trackBy = input<TrackByFunction<T> | undefined>(undefined);
    readonly striped = input(false, { transform: booleanAttribute });
    /** Takes the height of a flex-column parent instead of sizing to its rows; see `tumaet-ui-table-layout`. */
    readonly fill = input(false, { transform: booleanAttribute });
    readonly showSearch = input(true, { transform: booleanAttribute });
    /** Translation key of the search placeholder, which is also the accessible name of the search field. */
    readonly searchPlaceholder = input('tumAetUi.table.searchPlaceholder');
    /** Translation key of the text shown when there are no rows and nothing is loading. */
    readonly emptyMessage = input('tumAetUi.table.noResults');
    /** Initial page size. Once the reader picks another size in the paginator, the table keeps that choice. */
    readonly pageSize = input(50, { transform: numberAttribute });
    readonly pageSizeOptions = input<number[]>([10, 20, 50, 100, 200]);

    readonly showRowsPerPage = input(true, { transform: booleanAttribute });

    readonly showCurrentPageReport = input(true, { transform: booleanAttribute });
    /** `field` of the column the first `dataRequest` sorts by, in `initialSortDirection`. Read once after the first render. */
    readonly initialSortField = input<string | undefined>(undefined);
    readonly initialSortDirection = input<TumAetUiSortDirection>('asc');

    /**
     * Requests the rows of a zero-based page with the active page size, sort and search term: once after the first render, then on every
     * change. Sorting, searching and a new page size return to page 0; a search is sent 300 ms after the last keystroke.
     */
    readonly dataRequest = output<TumAetUiTableQueryEvent>();

    protected readonly faCircleQuestion = faCircleQuestion;
    protected readonly faMagnifyingGlass = faMagnifyingGlass;
    protected readonly faSort = faSort;
    protected readonly faSortDown = faSortDown;
    protected readonly faSortUp = faSortUp;

    private readonly table = viewChild<ElementRef<HTMLTableElement>>('table');
    private readonly page = signal(0);
    private readonly pageSizeState = signal<number | undefined>(undefined);
    private readonly sortState = signal<TumAetUiSortState | undefined>(undefined);
    private readonly searchTerm = signal('');
    private searchTimer?: ReturnType<typeof setTimeout>;

    protected readonly effectivePageSize = computed(() => this.pageSizeState() ?? this.pageSize());
    protected readonly currentPage = computed(() => this.page());
    protected readonly effectiveTrackBy = computed<TrackByFunction<T>>(() => this.trackBy() ?? ((_, item) => item));

    protected readonly tableClasses = computed(() => {
        const base = 'tumaet:w-full tumaet:border-separate tumaet:border-spacing-0 tumaet:text-sm';
        return this.striped() ? `${base} tumaet:[&_tbody_tr:nth-child(odd)]:bg-table-striped-background` : base;
    });

    constructor() {
        afterNextRender(() => {
            const field = this.initialSortField();
            if (field) {
                this.sortState.set({ field, direction: this.initialSortDirection() });
            }
            this.emitDataRequest();
        });
        // Moving a tracked row or column can briefly detach its focused control.
        const injector = inject(Injector);
        effect(() => {
            this.rows();
            this.columns();
            const table = this.table()?.nativeElement;
            const active = table?.ownerDocument.activeElement;
            if (table && active instanceof HTMLElement && table.contains(active)) {
                afterNextRender(
                    () => {
                        const doc = table.ownerDocument;
                        if (doc.activeElement === doc.body && table.contains(active)) {
                            active.focus({ preventScroll: true });
                        }
                    },
                    { injector },
                );
            }
        });
        effect(() => {
            const total = this.totalRecords();
            const rows = this.effectivePageSize();
            const lastPage = total > 0 ? Math.ceil(total / Math.max(1, rows)) - 1 : 0;
            if (this.page() > lastPage) {
                untracked(() => {
                    this.page.set(lastPage);
                    this.emitDataRequest();
                });
            }
        });
        this.destroyRef.onDestroy(() => clearTimeout(this.searchTimer));
    }

    /** Jump back to the first page and re-request. For consumers that own filtering themselves (`showSearch` off). */
    resetPage(): void {
        if (this.page() === 0) {
            return;
        }
        this.page.set(0);
        this.emitDataRequest();
    }

    protected columnName(col: ColumnDef<T>, index: number): string {
        return col.field ?? col.headerKey ?? col.header ?? `col-${index}`;
    }

    protected resolveValue(row: T, col: ColumnDef<T>): unknown {
        return col.field ? get(row, col.field) : undefined;
    }

    protected cellParams(row: T, col: ColumnDef<T>, rowIndex: number): CellRendererParams<T> {
        return { data: row, col, value: this.resolveValue(row, col), rowIndex };
    }

    protected columnVisibilityClasses(col: ColumnDef<T>): string {
        return col.hideBelow ? HIDE_BELOW_CLASSES[col.hideBelow] : '';
    }

    /** Headers are 30px high, so they never wrap: a long heading widens its column instead. */
    protected headerCellClasses(col: ColumnDef<T>): string {
        return `${this.columnVisibilityClasses(col)} tumaet:whitespace-nowrap`.trim();
    }

    protected ariaSortFor(col: ColumnDef<T>): 'ascending' | 'descending' | 'none' | undefined {
        if (!col.sort || !col.field) {
            return undefined;
        }
        const sort = this.sortState();
        if (!sort || sort.field !== col.field) {
            return 'none';
        }
        return sort.direction === 'asc' ? 'ascending' : 'descending';
    }
    protected sortDirection(col: ColumnDef<T>): 'none' | TumAetUiSortDirection {
        const sort = this.sortState();
        if (!sort || sort.field !== col.field) {
            return 'none';
        }
        return sort.direction;
    }

    protected sortIcon(col: ColumnDef<T>): IconDefinition {
        switch (this.sortDirection(col)) {
            case 'asc':
                return this.faSortUp;
            case 'desc':
                return this.faSortDown;
            default:
                return this.faSort;
        }
    }

    protected onSortClick(col: ColumnDef<T>): void {
        if (!col.sort || !col.field) {
            return;
        }
        const current = this.sortState();
        this.sortState.set(
            current && current.field === col.field ? { field: col.field, direction: current.direction === 'asc' ? 'desc' : 'asc' } : { field: col.field, direction: 'asc' },
        );
        this.page.set(0);
        this.emitDataRequest();
    }

    protected onSearchInput(value: string): void {
        clearTimeout(this.searchTimer);
        this.searchTimer = setTimeout(() => {
            this.searchTerm.set(value);
            this.page.set(0);
            this.emitDataRequest();
        }, SEARCH_DEBOUNCE_MS);
    }

    protected onPageChange(page: number): void {
        this.page.set(page);
        this.emitDataRequest();
    }

    protected onPageSizeChange(size: number): void {
        this.pageSizeState.set(size);
        this.page.set(0);
        this.emitDataRequest();
    }

    private emitDataRequest(): void {
        this.dataRequest.emit({
            pageIndex: this.page(),
            pageSize: this.effectivePageSize(),
            sort: this.sortState(),
            searchTerm: this.searchTerm().trim() || undefined,
        });
    }
}
