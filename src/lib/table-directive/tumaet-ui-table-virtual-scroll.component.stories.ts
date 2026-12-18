import { signal } from '@angular/core';
import { storyId } from '../../../.storybook/story-decorators';
import { argsToTemplate } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { expect, waitFor } from 'storybook/test';
import { TumAetUiTableVirtualScrollComponent } from './tumaet-ui-table-virtual-scroll.component';

const participants = (length: number) =>
    Array.from({ length }, (_, index) => ({
        id: index + 1,
        name: `Participant ${index + 1}`,
        score: 100 - (index % 31),
    }));
const items = participants(1_000);

const meta = preview.meta({
    title: 'Data Display/Virtual Scroll Table',
    component: TumAetUiTableVirtualScrollComponent<(typeof items)[number]>,
    args: {
        itemSize: 56,
        items,
        minWidth: '32rem',
        recycleRows: true,
        rowHover: true,
        scrollHeight: '280px',
        striped: true,
    },
    argTypes: {
        ariaDescribedBy: { control: false },
        itemSize: {
            control: {
                type: 'number',
                min: 1,
                step: 1,
            },
        },
        items: {
            control: false,
        },
        rowTemplate: {
            control: false,
        },
        size: {
            control: 'inline-radio',
            options: ['small', 'normal', 'large'],
        },
        trackBy: {
            control: false,
        },
    },
    render: (args) => ({
        props: { ...args, descriptionId: storyId('participant-table-description') },
        template: `
            <p [id]="descriptionId">Participant scores for the current course</p>
            <div [style.height]="scrollHeight === 'flex' ? '24rem' : null">
                <tumaet-ui-table-virtual-scroll
                    [rowTemplate]="row"
                    [ariaDescribedBy]="descriptionId"
                    ${argsToTemplate(args, { exclude: ['rowTemplate', 'trackBy', 'ariaDescribedBy'] })}
                >
                    <div role="columnheader" style="width: 16rem;">Participant</div>
                    <div role="columnheader">Score</div>
                </tumaet-ui-table-virtual-scroll>
            </div>

            <ng-template #row let-participant>
                <div role="cell" style="width: 16rem;">{{ participant.name }}</div>
                <div role="cell">{{ participant.score }}</div>
            </ng-template>
        `,
    }),
    parameters: {
        docs: { source: { code: '' } },
        layout: 'padded',
    },
});

/** Five rows fit in the viewport. The name and score come entirely from the participant, so `recycleRows` can reuse views as you scroll. Leave it off for rows that keep local edits. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiTableVirtualScrollComponent } from '@tumaet/ui-angular/table-directive';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTableVirtualScrollComponent],
    template:
        '<p id="scores-description">Participant scores for the current course</p>' +
        '<tumaet-ui-table-virtual-scroll [items]="participants" [itemSize]="56" [rowTemplate]="row"' +
        ' ariaDescribedBy="scores-description" minWidth="32rem" scrollHeight="280px" striped rowHover recycleRows>' +
        '<div role="columnheader" style="width: 16rem">Participant</div>' +
        '<div role="columnheader">Score</div>' +
        '</tumaet-ui-table-virtual-scroll>' +
        '<ng-template #row let-participant>' +
        '<div role="cell" style="width: 16rem">{{ participant.name }}</div>' +
        '<div role="cell">{{ participant.score }}</div>' +
        '</ng-template>',
})
export class ExampleComponent {
    readonly participants = Array.from({ length: 1_000 }, (_, i) => ({
        name: 'Participant ' + (i + 1),
        score: 100 - (i % 31),
    }));
}`,
            },
        },
    },
});

Default.test('respects the configured viewport height', { tags: ['!dev', '!manifest'] }, async ({ args, canvas }) => {
    const table = canvas.getByRole('table');
    await expect(table).toHaveAttribute('aria-rowcount', '1001');
    await expect(table).toHaveAccessibleDescription('Participant scores for the current course');

    const viewport = canvas.getByRole('rowgroup');
    const firstParticipant = canvas.getByRole('cell', { name: 'Participant 1' });
    await expect(firstParticipant).toBeVisible();
    await expect(viewport.getBoundingClientRect().height).toBe(Number.parseFloat(args.scrollHeight));
    await expect(firstParticipant.closest('[role="row"]')?.getBoundingClientRect().height).toBe(args.itemSize);
});

export const DeepScroll = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    args: { items: participants(10_000) },
    play: async ({ args, canvas, userEvent }) => {
        const viewport = canvas.getByRole('rowgroup');
        await userEvent.tab();
        await expect(viewport).toHaveFocus();
        const stripe = getComputedStyle(canvas.getByRole('row', { name: /^Participant 1 / })).backgroundColor;
        viewport.scrollTop = args.itemSize * 9000;
        const row = await canvas.findByRole('row', { name: /^Participant 9001 / });
        await expect(row).toHaveAttribute('aria-rowindex', '9002');
        await expect(row.getBoundingClientRect().top).toBe(viewport.getBoundingClientRect().top);
        await expect(getComputedStyle(row).backgroundColor).toBe(stripe);
        await expect(getComputedStyle(canvas.getByRole('row', { name: /^Participant 9002 / })).backgroundColor).not.toBe(stripe);

        viewport.scrollTop = viewport.scrollHeight;
        const last = await canvas.findByRole('row', { name: /^Participant 10000 / });
        await expect(last.getBoundingClientRect().bottom).toBe(viewport.getBoundingClientRect().bottom);
        await expect(canvas.getAllByRole('row').length).toBeLessThan(20);
        await expect(viewport).toHaveFocus();
    },
});

export const FocusedRow = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    render: () => {
        const records = signal(items);
        return {
            props: {
                records,
                byId: (_index: number, row: (typeof items)[number]) => row.id,
                reverse: () => records.update((rows) => rows.toReversed().map((row) => ({ ...row }))),
                shorten: () => records.update((rows) => rows.slice(0, 40)),
            },
            template: `
                <button type="button" (click)="reverse()">Reverse order</button>
                <tumaet-ui-table-virtual-scroll [items]="records()" [trackBy]="byId" [itemSize]="56" [rowTemplate]="row" scrollHeight="280px" recycleRows>
                    <div role="columnheader">Participant</div>
                    <div role="columnheader">Actions</div>
                </tumaet-ui-table-virtual-scroll>
                <ng-template #row let-participant>
                    <div role="cell">{{ participant.name }}</div>
                    <div role="cell">
                        <button type="button" [attr.aria-label]="'Reverse from ' + participant.name" (click)="reverse()">Reverse</button>
                        <button type="button" [attr.aria-label]="'Keep first 40 from ' + participant.name" (click)="shorten()">Keep first 40</button>
                    </div>
                </ng-template>
            `,
        };
    },
    play: async ({ canvas, userEvent }) => {
        const viewport = canvas.getByRole('rowgroup');
        const action = canvas.getByRole('button', { name: 'Reverse from Participant 1' });
        action.focus();
        viewport.scrollTop = 500 * 56;
        await canvas.findByRole('cell', { name: 'Participant 501' });
        await expect(action).toHaveFocus();

        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(action.closest('[role="row"]')).toHaveAttribute('aria-rowindex', '1001'));
        await expect(action).toHaveFocus();
        await expect(viewport.scrollTop).toBe(500 * 56);
        await expect(canvas.getAllByRole('row').length).toBeLessThan(20);

        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'Keep first 40 from Participant 1' })).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(viewport).toHaveFocus());
        const last = await canvas.findByRole('row', { name: /^Participant 961 / });
        await expect(last.getBoundingClientRect().bottom).toBe(viewport.getBoundingClientRect().bottom);

        const outside = canvas.getByRole('button', { name: 'Reverse order' });
        canvas.getByRole('button', { name: 'Reverse from Participant 961' }).focus();
        await userEvent.click(outside);
        await canvas.findByRole('cell', { name: 'Participant 1000' });
        await expect(outside).toHaveFocus();
    },
});

export const RevealAndResize = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    render: () => ({
        props: { items },
        template: `
            <button type="button" (click)="frame.hidden = false">Show scores</button>
            <button type="button" (click)="frame.style.height = '720px'">Expand scores</button>
            <div #frame hidden style="height: 360px; width: 20rem">
                <tumaet-ui-table-virtual-scroll [items]="items" [itemSize]="56" [rowTemplate]="row" minWidth="32rem" scrollHeight="flex">
                    <div role="columnheader" style="flex: 1">Participant</div>
                    <div role="columnheader" style="width: 6rem">Score</div>
                </tumaet-ui-table-virtual-scroll>
                <ng-template #row let-participant>
                    <div role="cell" style="flex: 1">{{ participant.name }}</div>
                    <div role="cell" style="width: 6rem">{{ participant.score }}</div>
                </ng-template>
            </div>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Show scores' }));
        const viewport = canvas.getByRole('rowgroup');
        await canvas.findByRole('cell', { name: 'Participant 6' });
        await userEvent.click(canvas.getByRole('button', { name: 'Expand scores' }));
        await canvas.findByRole('cell', { name: 'Participant 12' });
        const host = canvas.getByRole('table').parentElement!;
        host.scrollLeft = host.scrollWidth;
        await waitFor(async () => {
            await expect(host.scrollLeft).toBeGreaterThan(0);
            const score = canvas.getByRole('cell', { name: '100' });
            await expect(score.getBoundingClientRect().left).toBe(canvas.getByRole('columnheader', { name: 'Score' }).getBoundingClientRect().left);
            await expect(viewport.getBoundingClientRect().height).toBeGreaterThan(600);
        });
    },
});

/** Set `scrollHeight="flex"` to use the height available below the header. Give the parent a definite height, here 24rem. */
export const FlexibleHeight = meta.story({
    args: {
        scrollHeight: 'flex',
    },
});

FlexibleHeight.test('fills the available space with rows', { tags: ['!dev', '!manifest'] }, async ({ args, canvas }) => {
    await expect(canvas.getByRole('rowgroup').getBoundingClientRect().height).toBeGreaterThan(args.itemSize * 5);
});
