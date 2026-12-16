import { FormsModule } from '@angular/forms';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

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

/** Set `[allowEmpty]="false"` to keep an interval selected when its button is pressed again. By default, pressing it again clears the selection. */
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

export const KeyboardInteraction = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByRole('group', { name: 'Reporting interval' })).toBeVisible();
        const day = canvas.getByRole('button', { name: 'Day' });
        const week = canvas.getByRole('button', { name: 'Week' });

        await userEvent.tab();
        await expect(day).toHaveFocus();
        await expect(day).toHaveAttribute('aria-pressed', 'true');
        await userEvent.tab();
        await expect(week).toHaveFocus();
        await userEvent.keyboard(' ');
        await expect(day).toHaveAttribute('aria-pressed', 'false');
        await expect(week).toHaveAttribute('aria-pressed', 'true');
        await expect(args.changed).toHaveBeenCalledWith('week');
        await userEvent.keyboard(' ');
        await expect(week).toHaveAttribute('aria-pressed', 'true');
        await expect(args.changed).toHaveBeenCalledOnce();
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
