import { TemplateRef } from '@angular/core';

/**
 * A plain column reads `row[field]` literally. Supply an `accessor` for a nested or computed value.
 * With an accessor, `field` can be any column identifier, including a server's sort key.
 * `sort: true` requires a field and emits that exact string in `dataRequest.sort.field`.
 * A column without a field can still render an accessor or template.
 */
export type TumAetUiTableColumn<T> = ColumnOptions<T> &
    (
        | { field: keyof T & string; accessor?: never; sort?: boolean }
        | { field: string; accessor: (row: T) => unknown; sort?: boolean }
        | { field?: never; accessor?: (row: T) => unknown; sort?: false }
    );

interface ColumnOptions<T> {
    header?: string;
    headerKey?: string;
    /** Translation key for a hint explaining a column whose heading alone is ambiguous, shown behind a help icon. */
    headerTooltip?: string;
    /**
     * Minimum width as any CSS length. Prefer `rem` so a column sized to hold text grows with the reader's font.
     *
     * This is a floor, never a cap: the column claims the width whether or not its cells fill it, and the table can
     * only take the space back from a column that declares none. Set it where a cell would otherwise collapse to
     * nothing, not as a guess at how wide the content wants to be: auto layout already sizes a column to its content
     * and shares out whatever is left. Floors summing past the available width push the table into its scroller.
     */
    width?: string;
    hideBelow?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    /** Custom markup receiving the row and the resolved cell value in its implicit context. */
    templateRef?: TumAetUiTableCellTemplate<T>;
}

export interface TumAetUiTableCellContext<T> {
    data: T;
    col: TumAetUiTableColumn<T>;
    /** The accessor result, the direct field value, or `undefined` for a template-only column. */
    value: unknown;
    rowIndex: number;
}

export type TumAetUiTableCellTemplate<T> = TemplateRef<{ $implicit: TumAetUiTableCellContext<T> }>;

export type TumAetUiSortDirection = 'asc' | 'desc';

export interface TumAetUiSortState {
    field: string;
    direction: TumAetUiSortDirection;
}

export interface TumAetUiTableQueryEvent {
    pageIndex: number;
    pageSize: number;
    sort?: TumAetUiSortState;
    searchTerm?: string;
}

/** @deprecated Use `TumAetUiTableColumn` instead. */
export type ColumnDef<T> = TumAetUiTableColumn<T>;

/** @deprecated Use `TumAetUiTableCellContext` instead. */
export type CellRendererParams<T> = TumAetUiTableCellContext<T>;

/** @deprecated Use `TumAetUiTableCellTemplate` instead. */
export type CellTemplateRef<T> = TumAetUiTableCellTemplate<T>;
