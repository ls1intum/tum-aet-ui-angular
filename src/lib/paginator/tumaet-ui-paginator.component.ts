import { ChangeDetectionStrategy, Component, booleanAttribute, input, numberAttribute, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Pagination, PaginationLink, PaginationState } from '@ui-sdk/angular/pagination';
import { TumAetUiIconComponent, chevronDownIcon, chevronLeftIcon, chevronRightIcon, firstIcon, lastIcon } from '../internal/icon';
import { TumAetUiTranslatePipe } from '../i18n/tumaet-ui-translate.pipe';

const PAGE_LINK_SIZE = 3;
const NAV_BUTTON_CLASSES =
    'tumaet:inline-flex tumaet:h-7 tumaet:min-w-7 tumaet:shrink-0 tumaet:cursor-pointer tumaet:appearance-none tumaet:items-center tumaet:justify-center tumaet:rounded-md tumaet:border-0 tumaet:bg-transparent tumaet:px-1.5 tumaet:text-xs tumaet:tabular-nums tumaet:text-text tumaet:hover:bg-hover-background tumaet:disabled:pointer-events-none tumaet:disabled:opacity-40';

/**
 * Page through records when your application controls the current page and page size. Page indexes start at zero.
 *
 * Handle `pageChange` and `pageSizeChange` and bind the new values back to `page` and `pageSize`. The paginator never
 * updates either input itself.
 *
 * In a `tumaet-ui-table-layout`, mark the paginator with `tumAetUiTableFooter`. It adapts to its own width, stays on
 * one line and is at most 40px high.
 */
@Component({
    selector: 'tumaet-ui-paginator',
    templateUrl: './tumaet-ui-paginator.component.html',
    styleUrl: './tumaet-ui-paginator.component.css',
    imports: [TumAetUiIconComponent, FormsModule, TumAetUiTranslatePipe, Pagination, PaginationLink],
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TumAetUiPaginatorComponent {
    /** Accessible name of the navigation landmark. Defaults to the translated "Pagination"; set it when a page has several paginators. */
    readonly ariaLabel = input<string>();
    /** Total records in the consumer-owned result set. */
    readonly totalRecords = input(0, { transform: numberAttribute });
    /** Zero-based active page index. */
    readonly page = input(0, { transform: numberAttribute });
    /** Controlled number of records per page. */
    readonly pageSize = input(50, { transform: numberAttribute });
    /** Choices of the page-size select. Include the current `pageSize`, otherwise the select shows no value. */
    readonly pageSizeOptions = input<number[]>([10, 20, 50, 100, 200]);
    readonly disabled = input(false, { transform: booleanAttribute });
    /** Draws a border above the paginator. Turn it off where the content above already ends in one. */
    readonly showSeparator = input(true, { transform: booleanAttribute });
    /** Shows the range of records on the page, such as "41–60 of 128", which shrinks to the total in a narrow paginator. */
    readonly showCurrentPageReport = input(true, { transform: booleanAttribute });

    /** Keeps the page-size select in narrow tables. Up to 20rem wide, it replaces the first and last page shortcuts. */
    readonly compactPageSize = input(false, { transform: booleanAttribute });
    /** Shows the page-size select. A paginator narrower than 36rem hides it unless `compactPageSize` is set. */
    readonly showRowsPerPage = input(true, { transform: booleanAttribute });

    /** Requests a zero-based page without mutating `page`. */
    readonly pageChange = output<number>();
    /** Requests a page size without mutating `pageSize`. It does not request a page, so reset `page`, usually to 0, as well. */
    readonly pageSizeChange = output<number>();

    protected readonly firstPageIcon = firstIcon;
    protected readonly previousPageIcon = chevronLeftIcon;
    protected readonly nextPageIcon = chevronRightIcon;
    protected readonly lastPageIcon = lastIcon;
    protected readonly pageSizeIcon = chevronDownIcon;

    protected readonly navButtonClasses = NAV_BUTTON_CLASSES;

    protected report(page: number) {
        const total = this.totalRecords();
        const size = this.pageSize();
        return { first: total === 0 ? 0 : (page - 1) * size + 1, second: Math.min(total, page * size), total };
    }

    // Keep three adjacent page numbers even at the ends. The SDK's default range reserves space for ellipses.
    protected visiblePages({ page, pageCount }: PaginationState) {
        const start = Math.max(1, Math.min(page - 1, pageCount - PAGE_LINK_SIZE + 1));
        return Array.from({ length: Math.min(pageCount, PAGE_LINK_SIZE) }, (_, index) => ({ page: start + index }));
    }
}
