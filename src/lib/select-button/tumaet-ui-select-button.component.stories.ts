import { FormsModule } from '@angular/forms';
import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiSelectButtonComponent, TumAetUiSelectButtonSize } from './tumaet-ui-select-button.component';

interface IntervalOption {
    label: string;
    value: string;
    abbreviation: string;
}

interface SelectButtonStoryArgs {
    label: string;
    options: readonly IntervalOption[];
    selected: string | undefined;
    size: TumAetUiSelectButtonSize | undefined;
    allowEmpty: boolean;
    disabled: boolean;
    changed: (value: unknown) => void;
}

const OPTIONS: readonly IntervalOption[] = [
    { label: 'Day', value: 'day', abbreviation: 'D' },
    { label: 'Week', value: 'week', abbreviation: 'W' },
    { label: 'Month', value: 'month', abbreviation: 'M' },
];

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Select Button',
    component: TumAetUiSelectButtonComponent,
    args: {
        label: 'Reporting interval',
        options: OPTIONS,
        selected: 'day',
        size: undefined,
        allowEmpty: false,
        disabled: false,
        changed: fn(),
    },
    argTypes: {
        changed: { control: false },
        options: { control: 'object' },
        itemTemplate: { control: false },
        optionLabel: { control: false },
        optionValue: { control: false },
        selected: {
            control: { type: 'inline-radio', labels: { undefined: 'No selection' } },
            options: [undefined, ...OPTIONS.map((option) => option.value)],
        },
        size: {
            control: { type: 'inline-radio', labels: { undefined: 'Default' } },
            options: [undefined, 'small', 'large'],
        },
    },
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [FormsModule],
        }),
    ],
    render: (args: SelectButtonStoryArgs) => {
        return {
            props: { ...args, labelId: storyId('interval') },
            template: `
                <span [id]="labelId" class="tumaet-ui-story-label">{{ label }}</span>
                <tumaet-ui-select-button
                    [attr.aria-labelledby]="labelId"
                    [options]="options"
                    optionLabel="label"
                    optionValue="value"
                    [size]="size"
                    [allowEmpty]="allowEmpty"
                    [disabled]="disabled"
                    [(ngModel)]="selected"
                    (changed)="changed($event)"
                />
            `,
        };
    },
});

/** Choose an interval with the arrow keys. With `[allowEmpty]="false"`, pressing the selected interval again keeps it selected. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TumAetUiSelectButtonComponent } from '@tumaet/ui-angular/select-button';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [FormsModule, TumAetUiSelectButtonComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<span id="interval">Reporting interval</span>' +
        '<tumaet-ui-select-button aria-labelledby="interval" [options]="intervals" optionLabel="label" ' +
        'optionValue="value" [allowEmpty]="false" [(ngModel)]="selected" />',
})
export class ExampleComponent {
    readonly intervals = [
        { label: 'Day', value: 'day' },
        { label: 'Week', value: 'week' },
        { label: 'Month', value: 'month' },
    ];
    selected = 'day';
}`,
            },
        },
    },
});

/** Use `size="small"` to reduce the text size while keeping the full interval names visible. */
export const Small = meta.story({
    args: {
        size: 'small',
    },
});

/** Disable the group to keep Week selected while preventing changes to the reporting interval. */
export const Disabled = meta.story({
    args: {
        selected: 'week',
        disabled: true,
    },
});

async function expectSelection(button: HTMLElement, fill: Element = button) {
    const theme = getComputedStyle(button);
    await waitFor(async () => {
        await expect(fill).toHaveStyle({ backgroundColor: theme.getPropertyValue('--tumaet-ui-button-primary-background') });
        await expect(button).toHaveStyle({ color: theme.getPropertyValue('--tumaet-ui-button-primary-contrast') });
        if (fill !== button) {
            const indicator = fill.getBoundingClientRect();
            const selected = button.getBoundingClientRect();
            await expect(indicator.left).toBeCloseTo(selected.left, 0);
            await expect(indicator.width).toBeCloseTo(selected.width, 0);
        }
    });
}

export const KeyboardInteraction = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const group = canvas.getByRole('radiogroup', { name: 'Reporting interval' });
        const day = canvas.getByRole('radio', { name: 'Day' });
        const week = canvas.getByRole('radio', { name: 'Week' });
        await userEvent.tab();
        await expect(day).toHaveFocus();
        await expect(day).toBeChecked();
        await userEvent.keyboard('{ArrowRight}');
        await expect(week).toHaveFocus();
        await expect(day).not.toBeChecked();
        await expect(week).toBeChecked();
        await expect(args.changed).toHaveBeenCalledWith('week');
        await userEvent.keyboard(' ');
        await expect(week).toBeChecked();
        await expect(args.changed).toHaveBeenCalledOnce();
        await expectSelection(week, group.querySelector('[data-slot="segmented-control-indicator"]')!);
        await userEvent.tab();
        await expect(group.contains(document.activeElement)).toBe(false);
    },
});

export const RightToLeft = meta.story({
    tags: ['!dev', '!autodocs'],
    decorators: [componentWrapperDecorator((story) => `<div dir="rtl">${story}</div>`)],
    play: async ({ canvas, userEvent }) => {
        const group = canvas.getByRole('radiogroup', { name: 'Reporting interval' });
        const day = canvas.getByRole('radio', { name: 'Day' });
        const week = canvas.getByRole('radio', { name: 'Week' });
        await userEvent.tab();
        await expect(day).toHaveFocus();
        await userEvent.keyboard('{ArrowLeft}');
        await expect(week).toHaveFocus();
        await expect(week).toBeChecked();
        await expect(week.getBoundingClientRect().left).toBeLessThan(day.getBoundingClientRect().left);
        await expectSelection(week, group.querySelector('[data-slot="segmented-control-indicator"]')!);
    },
});

/** Allow a filter to be cleared. Move focus with the arrow keys and press Space to toggle an interval. */
export const Clearable = meta.story({
    args: { allowEmpty: true, selected: undefined },
    play: async ({ args, canvas, userEvent }) => {
        const week = canvas.getByRole('button', { name: 'Week' });
        await userEvent.tab();
        await userEvent.keyboard('{ArrowRight}');
        await expect(week).toHaveFocus();
        await expect(week).toHaveAttribute('aria-pressed', 'false');
        await userEvent.keyboard(' ');
        await expect(week).toHaveAttribute('aria-pressed', 'true');
        await expectSelection(week);
        await userEvent.keyboard(' ');
        await expect(week).toHaveAttribute('aria-pressed', 'false');
        await expect(args.changed).toHaveBeenLastCalledWith(undefined);
    },
});

/** Use `itemTemplate` to show initials while giving each button its full interval name for screen readers. */
export const CustomItemTemplate = meta.story({
    render: (args) => {
        return {
            props: { ...args, labelId: storyId('interval') },
            template: `
                <span [id]="labelId" class="tumaet-ui-story-label">{{ label }}</span>
                <tumaet-ui-select-button
                    [attr.aria-labelledby]="labelId"
                    [options]="options"
                    optionLabel="label"
                    optionValue="value"
                    [itemTemplate]="item"
                    [size]="size"
                    [allowEmpty]="allowEmpty"
                    [disabled]="disabled"
                    [(ngModel)]="selected"
                    (changed)="changed($event)"
                />
                <ng-template #item let-option>
                    <span aria-hidden="true">{{ option.abbreviation }}</span>
                    <span class="tumaet:sr-only">{{ option.label }}</span>
                </ng-template>
            `,
        };
    },
});
