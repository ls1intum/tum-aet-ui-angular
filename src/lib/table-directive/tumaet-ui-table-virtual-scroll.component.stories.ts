import { storyId } from '../../../.storybook/story-decorators';
import { argsToTemplate } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { expect, fireEvent } from 'storybook/test';
import { TumAetUiTableVirtualScrollComponent } from './tumaet-ui-table-virtual-scroll.component';

const items = Array.from({ length: 1_000 }, (_, index) => ({
    id: index + 1,
    name: `Participant ${index + 1}`,
    score: 100 - (index % 31),
}));

const meta = preview.meta({
    title: 'Data Display/Virtual Scroll Table',
    component: TumAetUiTableVirtualScrollComponent<(typeof items)[number]>,
    args: {
        itemSize: 56,
        items,
        minWidth: '32rem',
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

/** With `itemSize` set to 56 pixels, five rows fit in the 280-pixel viewport. Scrolling brings more of the 1,000 participants into view. */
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
        ' ariaDescribedBy="scores-description" minWidth="32rem" scrollHeight="280px" striped rowHover>' +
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

    play: async ({ args, canvas }) => {
        const table = canvas.getByRole('table');
        await expect(table).toHaveAttribute('aria-rowcount', '1001');
        await expect(table).toHaveAccessibleDescription('Participant scores for the current course');

        const viewport = canvas.getByRole('rowgroup');
        const firstParticipant = canvas.getByText('Participant 1');
        await expect(firstParticipant).toBeVisible();
        await expect(viewport.getBoundingClientRect().height).toBe(Number.parseFloat(args.scrollHeight));
        await expect(firstParticipant.closest('[role="row"]')?.getBoundingClientRect().height).toBe(args.itemSize);
    },
});

export const DeepScroll = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    play: async ({ args, canvas }) => {
        const viewport = canvas.getByRole('rowgroup');
        await fireEvent.scroll(viewport, { target: { scrollTop: args.itemSize * 900 } });
        const participant = await canvas.findByRole('cell', { name: 'Participant 901' });
        await expect(participant).toBeVisible();
        await expect(participant.closest('[role="row"]')).toHaveAttribute('aria-rowindex', '902');
    },
});

/** Set `scrollHeight="flex"` to use the height available below the header. Give the parent a definite height, here 24rem. */
export const FlexibleHeight = meta.story({
    args: {
        scrollHeight: 'flex',
    },
    play: async ({ args, canvas }) => {
        await expect(canvas.getByRole('rowgroup').getBoundingClientRect().height).toBeGreaterThan(args.itemSize * 5);
    },
});
