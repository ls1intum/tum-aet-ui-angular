import { NgTemplateOutlet } from '@angular/common';
import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    ElementRef,
    TemplateRef,
    TrackByFunction,
    afterNextRender,
    booleanAttribute,
    computed,
    inject,
    input,
    signal,
    viewChild,
} from '@angular/core';
import { TumAetUiTableSize } from './tumaet-ui-table.directive';

const BUFFER_ROWS = 3;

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
 * Only rows in or near the viewport enter the DOM.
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

    /** Identifies rows when `items` changes. Defaults to the item itself. */
    readonly trackBy = input<TrackByFunction<T> | undefined>(undefined);
    readonly ariaDescribedBy = input<string | undefined>(undefined);

    protected readonly isFlexHeight = computed(() => this.scrollHeight() === 'flex');
    protected readonly viewportHeight = computed(() => (this.isFlexHeight() ? undefined : this.scrollHeight()));

    private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');
    // The content box excludes a classic scrollbar, so the header matches the width of the rows.
    protected readonly bounds = signal<DOMRectReadOnly | undefined>(undefined);
    protected readonly scrollTop = signal(0);

    // Allow a partial row at each edge. Clamp before the browser updates scrollTop after filtering.
    private readonly visibleCount = computed(() => Math.ceil((this.bounds()?.height ?? 0) / this.itemSize()) + 1);
    private readonly firstVisible = computed(() => {
        const first = Math.floor(this.scrollTop() / this.itemSize());
        return Math.max(0, Math.min(first, this.items().length - this.visibleCount()));
    });
    protected readonly start = computed(() => Math.max(0, this.firstVisible() - BUFFER_ROWS));
    protected readonly visibleRows = computed(() => {
        const start = this.start();
        const end = this.firstVisible() + this.visibleCount() + BUFFER_ROWS;
        const trackBy = this.trackBy();
        return this.items()
            .slice(start, end)
            .map((item, offset) => {
                const index = start + offset;
                return { item, index, key: trackBy ? trackBy(index, item) : item };
            });
    });

    constructor() {
        const destroyRef = inject(DestroyRef);
        afterNextRender(() => {
            if (typeof ResizeObserver === 'undefined') {
                return;
            }
            const observer = new ResizeObserver(([entry]) => this.bounds.set(entry.contentRect));
            observer.observe(this.viewport().nativeElement);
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
        const base = 'tumaet-ui-vs-row tumaet:box-border tumaet:flex tumaet:items-center tumaet:text-sm tumaet:text-text tumaet:border-b tumaet:border-border';
        const hover = this.rowHover() ? ' tumaet:hover:bg-hover-background' : '';
        return `${base}${hover} ${HEADER_PADDING[this.size()]}`;
    });
    protected stripeClass(index: number): string {
        return this.striped() && index % 2 === 0 ? ' tumaet:bg-table-striped-background' : '';
    }
}
