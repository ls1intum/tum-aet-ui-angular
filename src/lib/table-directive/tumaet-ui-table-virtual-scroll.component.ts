import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    Renderer2,
    TemplateRef,
    TrackByFunction,
    afterNextRender,
    booleanAttribute,
    computed,
    inject,
    input,
    linkedSignal,
    signal,
    viewChild,
} from '@angular/core';
import { preserveFocusOnMove } from '../internal/preserve-focus-on-move';
import { TumAetUiTableSize } from './tumaet-ui-table.directive';

const BUFFER_ROWS = 5;
const MIN_BUFFER_ROWS = 2;

interface VirtualRow<T> {
    index: number;
    item: T;
    key: unknown;
}

interface RowWindow<T> {
    rows: VirtualRow<T>[];
    items: readonly T[];
    trackBy: TrackByFunction<T> | undefined;
}

function positiveRowHeight(size: number): number {
    if (!Number.isFinite(size) || size <= 0) {
        throw new RangeError('itemSize must be a positive, finite row height in pixels.');
    }
    return size;
}

const HEADER_PADDING: Record<TumAetUiTableSize, string> = {
    small: 'tumaet:px-2 tumaet:py-1.5',
    normal: 'tumaet:px-4 tumaet:py-3',
    large: 'tumaet:px-5 tumaet:py-4',
};

/**
 * Display a large in-memory collection when every row has the same height. Set `itemSize` to that height in pixels.
 * Only rows in or near the viewport and the row with keyboard focus enter the DOM. If that row disappears,
 * focus returns to the scrolling area.
 *
 * The table uses ARIA roles in place of a native `<table>`. Project headers with `role="columnheader"` and give each
 * cell in `rowTemplate` the `role="cell"` attribute. Match each header's width to its cells to align the columns.
 */
@Component({
    selector: 'tumaet-ui-table-virtual-scroll',
    templateUrl: './tumaet-ui-table-virtual-scroll.component.html',
    styleUrl: './tumaet-ui-table-virtual-scroll.component.css',
    imports: [NgTemplateOutlet],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiTableVirtualScrollComponent<T> {
    readonly items = input.required<readonly T[]>();

    /** Positive fixed row height in CSS pixels, including padding and borders. */
    readonly itemSize = input.required<number, number>({ transform: positiveRowHeight });

    readonly rowTemplate = input.required<TemplateRef<{ $implicit: T; index: number }>>();

    readonly size = input<TumAetUiTableSize>('normal');

    readonly striped = input(false, { transform: booleanAttribute });

    readonly rowHover = input(false, { transform: booleanAttribute });

    /** Height of the scrolling rows as a CSS length, or `flex` to fill the height of the parent, which then needs a definite height. */
    readonly scrollHeight = input<string>('flex');

    /** Minimum width of the table as a CSS length. In a narrower container, header and rows scroll sideways together. */
    readonly minWidth = input<string | undefined>(undefined);

    /** A stable, unique key keeps focused controls with their row when `items` changes. Defaults to the item itself. */
    readonly trackBy = input<TrackByFunction<T> | undefined>(undefined);

    /**
     * Reuse offscreen views for other records while scrolling. Enable this when all row state comes from bindings.
     * Leave it off for uncontrolled inputs or components that keep their own per-record state.
     */
    readonly recycleRows = input(false, { transform: booleanAttribute });

    readonly ariaDescribedBy = input<string | undefined>(undefined);

    protected readonly isFlexHeight = computed(() => this.scrollHeight() === 'flex');
    protected readonly viewportHeight = computed(() => (this.isFlexHeight() ? undefined : this.scrollHeight()));

    private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
    // The content box excludes a classic scrollbar, so the header matches the width of the rows.
    protected readonly bounds = signal<DOMRectReadOnly | undefined>(undefined);
    private readonly scrollTop = signal(0);

    // Allow a partial row at each edge. Clamp before the browser updates scrollTop after filtering.
    private readonly visibleCount = computed(() => Math.ceil((this.bounds()?.height ?? 0) / this.itemSize()) + 1);
    private readonly firstVisible = computed(() => {
        const first = Math.floor(this.scrollTop() / this.itemSize());
        return Math.max(0, Math.min(first, this.items().length - this.visibleCount()));
    });

    // Keep the same keyed window until either buffer falls below the minimum.
    private readonly windowAnchor = linkedSignal<number, number>({
        source: this.firstVisible,
        computation: (first, previous) => (previous && Math.abs(first - previous.value) <= BUFFER_ROWS - MIN_BUFFER_ROWS ? previous.value : first),
    });

    // Look up a moved key only on data changes. Scrolling and resizing never scan the collection.
    protected readonly focusedRow = linkedSignal<readonly T[], VirtualRow<T> | undefined>({
        source: this.items,
        computation: (items, previous) => {
            const row = previous?.value;
            if (!row) {
                return undefined;
            }
            const matches = (item: T, index: number) => Object.is(this.rowKey(index, item), row.key);
            const index = row.index < items.length && matches(items[row.index], row.index) ? row.index : items.findIndex(matches);
            return index < 0 ? undefined : { index, item: items[index], key: row.key };
        },
    });

    private readonly windowRows = computed(() => {
        const items = this.items();
        const start = Math.max(0, this.windowAnchor() - BUFFER_ROWS);
        const end = Math.min(items.length, this.windowAnchor() + this.visibleCount() + BUFFER_ROWS);
        return Array.from({ length: end - start }, (_, offset) => {
            const index = start + offset;
            return { index, item: items[index], key: this.rowKey(index, items[index]) };
        });
    });

    // Tabbing between mounted controls need not rebuild the window or recalculate its keys.
    private readonly visibleRows = computed(() => {
        const rows = this.windowRows();
        const focused = this.focusedRow();
        if (!focused || !rows.length) {
            return rows;
        }
        if (focused.index < rows[0].index) {
            return [focused, ...rows];
        }
        if (focused.index > rows[rows.length - 1].index) {
            return [...rows, focused];
        }
        return rows;
    });

    // Reserve surviving keys first, including the focused row outside the window. Only scrolling the same
    // collection can reassign a view. Filtering out a focused record must destroy its control, never retarget it.
    protected readonly renderedRows = linkedSignal<RowWindow<T>, { row: VirtualRow<T>; view: symbol }[]>({
        source: () => ({ rows: this.visibleRows(), items: this.items(), trackBy: this.trackBy() }),
        computation: ({ rows, items, trackBy }, previous) => {
            const available = new Map(previous?.value.map(({ row, view }) => [row.key, view]));
            const retained = rows.map((row) => {
                const view = available.get(row.key);
                available.delete(row.key);
                return view;
            });
            const sameCollection = items === previous?.source.items && trackBy === previous.source.trackBy;
            const pool = this.recycleRows() && sameCollection ? available.values() : undefined;
            return rows.map((row, i) => ({ row, view: retained[i] ?? pool?.next().value ?? Symbol() }));
        },
    });

    private rowKey(index: number, item: T): unknown {
        const trackBy = this.trackBy();
        return trackBy ? trackBy(index, item) : item;
    }

    protected releaseFocus(): void {
        // A move can fire focusout before Angular has reinserted the control and restored focus.
        const viewport = this.viewport().nativeElement;
        queueMicrotask(() => {
            const active = viewport.ownerDocument.activeElement;
            if (active === viewport || !viewport.contains(active)) {
                this.focusedRow.set(undefined);
            }
        });
    }

    constructor() {
        preserveFocusOnMove(this.viewport, this.visibleRows, 'container');
        const destroyRef = inject(DestroyRef);
        const renderer = inject(Renderer2);
        afterNextRender(() => {
            const viewport = this.viewport().nativeElement;
            // A template listener would mark the table for checking even when the window stays put.
            destroyRef.onDestroy(renderer.listen(viewport, 'scroll', () => this.scrollTop.set(viewport.scrollTop)));
            if (typeof ResizeObserver === 'undefined') {
                return;
            }
            const observer = new ResizeObserver(([entry]) => this.bounds.set(entry.contentRect));
            observer.observe(viewport);
            destroyRef.onDestroy(() => observer.disconnect());
        });
    }

    protected readonly headerClasses = computed(() => {
        const base =
            'tumaet-ui-vs-header tumaet:box-border tumaet:flex tumaet:text-sm tumaet:font-semibold tumaet:text-text tumaet:bg-table-header ' +
            'tumaet:border-b tumaet:border-border';
        return `${base} ${HEADER_PADDING[this.size()]}`;
    });

    protected readonly rowClasses = computed(() => {
        const base =
            'tumaet-ui-vs-row tumaet:absolute tumaet:w-full tumaet:box-border tumaet:flex tumaet:items-center tumaet:text-sm tumaet:text-text tumaet:border-b tumaet:border-border';
        const hover = this.rowHover() ? ' tumaet:hover:bg-hover-background' : '';
        return `${base}${hover} ${HEADER_PADDING[this.size()]}`;
    });
    protected stripeClass(index: number): string {
        return this.striped() && index % 2 === 0 ? ' tumaet:bg-table-striped-background' : '';
    }
}
