import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, booleanAttribute, computed, contentChildren, inject, input, signal } from '@angular/core';
import { TumAetUiEmptyStateComponent } from '../empty-state/tumaet-ui-empty-state.component';
import { TumAetUiEmptyStateActionsDirective } from '../empty-state/tumaet-ui-empty-state-slot.directive';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';
import { TumAetUiProgressSpinnerComponent } from '../progress-spinner/tumaet-ui-progress-spinner.component';
import { TumAetUiTableEmptyLayoutActionsDirective } from './tumaet-ui-table-empty-layout-actions.directive';

/**
 * The measured frame never gets smaller than this: toolbar, header, about eight rows and the footer. A table far down a
 * scrolling page (below other tables or forms) then stays usable and the page scrolls instead of squeezing the rows.
 */
const MIN_HEIGHT_PX = 320;
/** Space kept free below the frame inside its scroll container. */
const BOTTOM_GAP_PX = 12;
const OFFSET_PROPERTY = '--table-layout-offset';

function scrollParent(element: HTMLElement): HTMLElement | undefined {
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const overflowY = getComputedStyle(parent).overflowY;
        if (overflowY === 'auto' || overflowY === 'scroll') {
            return parent;
        }
    }
    return undefined;
}

/**
 * Keep the toolbar and footer in view while only the table body scrolls. The toolbar is 40px high by default and
 * the standard paginator footer is at most 40px high. The 30px column header of `table[tumAetUiTable]` sticks to
 * the top of the body.
 *
 * ```html
 * <tumaet-ui-table-layout [loading]="loading()">
 *     <div tumAetUiTableToolbar>search, filters, actions</div>
 *     <table tumAetUiTable>…</table>
 *     <tumaet-ui-paginator tumAetUiTableFooter … />
 * </tumaet-ui-table-layout>
 * ```
 *
 * The toolbar scrolls horizontally when controls do not fit on one line. On narrow screens, collapse labels to icons
 * and keep the controls' accessible names.
 *
 * With preserved whitespace, wrapping a slotted node in `@if` can prevent Angular from projecting it (NG8011).
 * Set `[hidden]` on the node or move `@if` inside it.
 *
 * Set `empty` only when loading has finished and there are no rows. The empty state appears centered below the column
 * header. Set `emptyTitle` and `emptyDescription` to translation keys and project actions such as “Create” with
 * `[tumAetUiTableEmptyLayoutActions]`.
 *
 * By default, the frame grows with the table. It measures the space below its top edge in the scroll container and
 * updates the height limit on resize. The measured limit stays at least 320px so a short viewport can scroll the page.
 *
 * For stacked frames or a container without a definite height, set `--table-layout-offset` on the frame or an ancestor.
 * This CSS length represents the space around the table and sets a viewport-based height limit. If a parent already
 * provides the height, set `fill` to take the available space.
 */
@Component({
    selector: 'tumaet-ui-table-layout',
    templateUrl: './tumaet-ui-table-layout.component.html',
    styleUrl: './tumaet-ui-table-layout.component.css',
    imports: [TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateComponent, TumAetUiProgressSpinnerComponent, TumAetUiTranslatePipe],
    host: {
        '[class.tumaet-ui-table-layout-fill]': 'fill()',
        '[attr.aria-busy]': "loading() ? 'true' : null",
        '[style.max-height]': 'maxHeight()',
    },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiTableLayoutComponent {
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    private readonly destroyRef = inject(DestroyRef);

    protected readonly emptyActions = contentChildren(TumAetUiTableEmptyLayoutActionsDirective, { descendants: true });

    /** Dims the body and shows a spinner while the consumer loads rows. */
    readonly loading = input(false, { transform: booleanAttribute });
    /** Takes the height of a flex-column parent instead of sizing to the table. */
    readonly fill = input(false, { transform: booleanAttribute });
    /** Gives the empty area the background of the first row when the table uses striped rows. */
    readonly striped = input(false, { transform: booleanAttribute });
    /** Shows the empty state in the body, under the column header, instead of leaving it blank. Bind it to "no rows and not loading". */
    readonly empty = input(false, { transform: booleanAttribute });
    /** Translation key of the empty state text. It becomes a heading above `emptyDescription` when that is set. */
    readonly emptyTitle = input('tumAetUi.table.empty');
    /** Optional translation key of a sentence below the heading, for example how to add the first entry. */
    readonly emptyDescription = input<string | undefined>(undefined);

    private readonly measuredHeight = signal<number | undefined>(undefined);
    protected readonly maxHeight = computed(() => {
        const measured = this.measuredHeight();
        return measured === undefined || this.fill() ? null : `${Math.max(MIN_HEIGHT_PX, measured)}px`;
    });

    constructor() {
        afterNextRender(() => this.observeAvailableHeight());
    }

    /** An explicit offset, set by the page on the frame or an ancestor, keeps the viewport based cap of the stylesheet. */
    private hasExplicitOffset(): boolean {
        return getComputedStyle(this.host).getPropertyValue(OFFSET_PROPERTY).trim() !== '';
    }

    private observeAvailableHeight(): void {
        // A missing observer is a test environment.
        if (typeof ResizeObserver === 'undefined') {
            return;
        }
        const container = scrollParent(this.host);
        // Checked on every measurement, not once: styles of a frame that is created inside an overlay may not be resolved yet
        // when it renders for the first time, and the later resize that follows must not keep a measured cap.
        const measure = () => this.measuredHeight.set(this.hasExplicitOffset() ? undefined : this.availableHeight(container));
        const observer = new ResizeObserver(measure);
        observer.observe(container ?? document.documentElement);
        if (this.host.parentElement) {
            observer.observe(this.host.parentElement);
        }
        this.destroyRef.onDestroy(() => observer.disconnect());
        measure();
    }

    /** Height from the top of the frame, as laid out without scrolling, to the bottom of its scroll container. */
    private availableHeight(container: HTMLElement | undefined): number {
        const top = this.host.getBoundingClientRect().top;
        if (container) {
            return Math.floor(container.clientHeight - (top - container.getBoundingClientRect().top + container.scrollTop) - BOTTOM_GAP_PX);
        }
        return Math.floor(window.innerHeight - (top + window.scrollY) - BOTTOM_GAP_PX);
    }
}
