import { signal } from '@angular/core';
import { componentWrapperDecorator } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { useArgs } from 'storybook/preview-api';
import { expect, fn, waitFor } from 'storybook/test';
import { TumAetUiPaginatorComponent } from './tumaet-ui-paginator.component';

interface PaginatorStoryArgs {
    disabled: boolean;
    page: number;
    pageChange: (page: number) => void;
    pageSize: number;
    pageSizeChange: (pageSize: number) => void;
    totalRecords: number;
}

const meta = preview.meta({
    title: 'Data Display/Paginator',
    component: TumAetUiPaginatorComponent,
    args: {
        ariaLabel: 'Participants',
        page: 2,
        pageChange: fn(),
        pageSize: 20,
        pageSizeChange: fn(),
        totalRecords: 128,
        disabled: false,
    },
    argTypes: {
        page: { control: { type: 'number', min: 0, step: 1 } },
        pageChange: { control: false },
        pageSize: { control: { type: 'number', min: 1, step: 1 } },
        pageSizeChange: { control: false },
        totalRecords: { control: { type: 'number', min: 0, step: 1 } },
    },
    render: function Render(args) {
        const [{ page, pageSize }, updateArgs] = useArgs<PaginatorStoryArgs>();
        return {
            props: {
                ...args,
                page,
                pageSize,
                pageChange: (nextPage: number) => {
                    updateArgs({ page: nextPage });
                    args.pageChange?.(nextPage);
                },
                pageSizeChange: (nextPageSize: number) => {
                    updateArgs({ page: 0, pageSize: nextPageSize });
                    args.pageSizeChange?.(nextPageSize);
                },
            },
        };
    },
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
});

/** Page numbers start at 1 in the interface and 0 in `page`. This example resets `page` to 0 when it receives `pageSizeChange`. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiPaginatorComponent } from '@tumaet/ui-angular/paginator';

@Component({
    selector: 'app-example',
    imports: [TumAetUiPaginatorComponent],
    template:
        '<tumaet-ui-paginator ariaLabel="Participants" [totalRecords]="128"' +
        ' [page]="page()" [pageSize]="pageSize()" (pageChange)="page.set($event)"' +
        ' (pageSizeChange)="resize($event)" />',
})
export class ExampleComponent {
    readonly page = signal(2);
    readonly pageSize = signal(20);

    resize(size: number): void {
        this.pageSize.set(size);
        this.page.set(0);
    }
}`,
            },
        },
    },
});

/** With zero records, the range starts and ends at zero and the navigation arrows are disabled. */
export const Empty = meta.story({
    args: {
        page: 0,
        totalRecords: 0,
    },
});

/** Keep the page size available in a narrow table. Previous and Next fit alongside the page count. */
export const Compact = meta.story({
    args: { compactPageSize: true, page: 5240, totalRecords: 120000 },
    decorators: [componentWrapperDecorator((story) => `<div style="width: 18rem; max-width: 100%">${story}</div>`)],
});

Compact.test('skips unavailable steps in the tab order', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const nav = canvas.getByRole('navigation', { name: 'Participants' });
    await expect(nav.clientHeight).toBe(40);
    await expect(nav.scrollWidth).toBeLessThanOrEqual(nav.clientWidth);
    await userEvent.tab();
    await expect(canvas.getByRole('combobox', { name: 'Rows per page' })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Previous page' })).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('button', { name: 'Next page' })).toHaveFocus();
});

/** Set `disabled` while a request is pending to prevent changes to both the page and the page size. */
export const Disabled = meta.story({
    args: {
        compactPageSize: true,
        disabled: true,
    },
});

Disabled.test('disables navigation and page size changes', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Rows per page' })).toBeDisabled();
    await expect(canvas.getByRole('button', { name: 'Next page' })).toBeDisabled();
});

/** A surrounding `dir="rtl"` mirrors the arrows and their positions while Next still advances the page index. */
export const RightToLeft = meta.story({
    decorators: [componentWrapperDecorator((story) => `<div dir="rtl">${story}</div>`)],
});

RightToLeft.test('places the next step on the left', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const previous = canvas.getByRole('button', { name: 'Previous page' });
    const next = canvas.getByRole('button', { name: 'Next page' });
    await expect(next.getBoundingClientRect().left).toBeLessThan(previous.getBoundingClientRect().left);
    for (const button of [previous, next]) {
        await expect(getComputedStyle(button.firstElementChild!).scale).toBe('-1 1');
    }
});

Default.test('requests the next page', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('navigation', { name: 'Participants' })).toBeVisible();
    canvas.getByRole('button', { name: 'Next page' }).focus();
    await userEvent.keyboard('{Enter}');
    await expect(args.pageChange).toHaveBeenCalledTimes(1);
    await expect(args.pageChange).toHaveBeenCalledWith(3);
});

export const PageLinkFocus = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    render: ({ pageChange }) => ({
        props: { current: signal(2), pageChange },
        template: `
            <tumaet-ui-paginator [totalRecords]="500" [page]="current()" [pageSize]="50"
                (pageChange)="current.set($event); pageChange($event)" />
        `,
    }),
    play: async ({ args, canvas, userEvent }) => {
        const fourth = canvas.getByRole('button', { name: '4' });
        fourth.focus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(fourth).toHaveAttribute('aria-current', 'page'));
        await expect(fourth).toHaveFocus();
        await expect(canvas.getByRole('button', { name: '5' })).toBeVisible();
        await userEvent.keyboard(' ');
        await expect(args.pageChange).toHaveBeenCalledTimes(1);
        await expect(args.pageChange).toHaveBeenCalledWith(3);
        await userEvent.tab({ shift: true });
        const third = canvas.getByRole('button', { name: '3' });
        await expect(third).toHaveFocus();
        await userEvent.keyboard(' ');
        await waitFor(() => expect(third).toHaveAttribute('aria-current', 'page'));
        await expect(third).toHaveFocus();
        await expect(args.pageChange).toHaveBeenCalledTimes(2);
    },
});
