import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import dayjs from 'dayjs/esm';
import { expect, fn, screen, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator } from '../../../.storybook/story-decorators';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@ui-sdk/angular/dialog';
import { Tooltip, TooltipContent, TooltipTrigger } from '@ui-sdk/angular/tooltip';
import { TumAetUiDatePickerComponent } from './tumaet-ui-date-picker.component';

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Date Picker',
    component: TumAetUiDatePickerComponent,
    args: {
        ariaLabel: 'Deadline',
        labelName: 'Deadline',
        value: dayjs('2026-06-13T08:30:00'),
        valueChange: fn(),
    },
    argTypes: {
        size: { control: { type: 'inline-radio', labels: { undefined: 'Default' } }, options: [undefined, 'small', 'large'] },
        inputId: { control: false },
        value: {
            control: false,
        },
        startAt: { control: false },
        min: { control: false },
        max: { control: false },
        valueChange: { control: false },
        inputValidityChange: { control: false },
        touch: { control: false },
    },
    decorators: [formStoryDecorator],
});

/** Type a deadline in `DD.MM.YYYY HH:mm` format or press Arrow Down to open the calendar. Escape closes the calendar and returns focus to the opener. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import dayjs from 'dayjs/esm';
import { TumAetUiDatePickerComponent } from '@tumaet/ui-angular/date-picker';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiDatePickerComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<tumaet-ui-date-picker labelName="Deadline" ariaLabel="Deadline" [(value)]="deadline" />',
})
export class ExampleComponent {
    readonly deadline = signal<dayjs.Dayjs | undefined>(dayjs('2026-06-13T08:30:00'));
}`,
            },
        },
    },
});

/** For a compact toolbar, combine `size="small"` with `dateOnly`. Supply `ariaLabel` when hiding the visible label. */
export const SmallDateOnly = meta.story({
    args: {
        size: 'small',
        dateOnly: true,
        hideLabelName: true,
        hideValidationMessage: true,
        shouldDisplayTimeZoneWarning: false,
    },
});

export const CalendarInteraction = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const input = canvas.getByRole('combobox', { name: 'Deadline' });
        const trigger = canvas.getByRole('button', { name: 'Open calendar' });
        await userEvent.click(trigger);

        const dialog = await screen.findByRole('dialog', { name: 'Choose date and time' });
        await waitFor(() => expect(within(dialog).getByRole('grid', { name: 'June 2026' })).toBeVisible());
        await expect(input).toHaveAttribute('aria-controls', dialog.id);
        const selectedDay = within(dialog).getByRole('gridcell', { selected: true });
        await expect(selectedDay).toHaveAttribute('data-date', '2026-06-13');
        await waitFor(() => expect(selectedDay).toHaveFocus());
        await userEvent.tab({ shift: true });
        await userEvent.tab({ shift: true });
        await expect(within(dialog).getByRole('button', { name: /Previous month/ })).toHaveFocus();
        await userEvent.tab({ shift: true });
        await expect(within(dialog).getByRole('button', { name: 'Done' })).toHaveFocus();
        await userEvent.tab();
        await userEvent.tab();
        await userEvent.tab();
        await expect(selectedDay).toHaveFocus();
        await userEvent.keyboard('{PageDown}');
        await waitFor(() => expect(within(dialog).getByRole('gridcell', { name: /July 13, 2026/ })).toHaveFocus());

        const dialogRemoved = waitForElementToBeRemoved(dialog);
        await userEvent.keyboard('{Escape}');
        await dialogRemoved;
        await waitFor(() => expect(trigger).toHaveFocus());
        await expect(args.valueChange).not.toHaveBeenCalled();

        await userEvent.click(canvas.getByRole('button', { name: 'Clear date' }));
        await expect(input).toHaveFocus();
        await expect(input).toHaveValue('');
        await expect(args.valueChange).toHaveBeenCalledOnce();
        await expect(args.valueChange).toHaveBeenCalledWith(undefined);
        await expect(getComputedStyle(input).outlineWidth).toBe('2px');
    },
});

/** `min` and `max` restrict the calendar to 10–20 June. Validate typed dates separately. Use `tumAetUiDatePickerLabelAddon` for help beside the label. */
export const LimitedRange = meta.story({
    args: {
        value: dayjs('2026-06-15T08:30:00'),
        min: dayjs('2026-06-10'),
        max: dayjs('2026-06-20'),
    },
    decorators: [moduleMetadata({ imports: [FaIconComponent, Tooltip, TooltipContent, TooltipTrigger] })],
    render: (args) => ({
        props: { ...args, faCircleQuestion },
        template: `
            <tumaet-ui-date-picker ${argsToTemplate(args)}>
                <ng-container tumAetUiDatePickerLabelAddon uiTooltip>
                    <fa-icon uiTooltipTrigger [icon]="faCircleQuestion" tabindex="0" role="img" aria-label="Help" />
                    <div *uiTooltipContent>Choose a day from 10 to 20 June.</div>
                </ng-container>
            </tumaet-ui-date-picker>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Open calendar' }));

        const dialog = await screen.findByRole('dialog', { name: 'Choose date and time' });
        const before = within(dialog).getByRole('gridcell', { name: /June 9, 2026/ });
        const inside = within(dialog).getByRole('gridcell', { name: /June 12, 2026/ });
        await expect(before).toHaveAttribute('aria-disabled', 'true');
        await expect(inside).not.toHaveAttribute('aria-disabled');
    },
});

/** Use `timeOnly` to edit hours and minutes in `HH:mm` format. The picker preserves the existing date or uses today for an empty field. */
export const TimeOnly = meta.story({
    args: {
        ariaLabel: 'Session start',
        labelName: 'Session start',
        timeOnly: true,
    },
    play: async ({ canvas, userEvent }) => {
        const field = canvas.getByRole('combobox', { name: 'Session start' });
        await expect(field).toHaveValue('08:30');

        const trigger = canvas.getByRole('button', { name: 'Open clock' });
        await userEvent.click(trigger);

        const dialog = await screen.findByRole('dialog', { name: 'Choose time' });
        await expect(within(dialog).queryByRole('grid')).toBeNull();

        const hour = within(dialog).getByRole('textbox', { name: 'Hour' });
        await waitFor(() => expect(hour).toHaveFocus());
        await userEvent.clear(hour);
        await userEvent.type(hour, '10');
        await userEvent.tab();

        await expect(field).toHaveValue('10:30');
    },
});

/** A time-only field rejects a full date and time. The invalid text stays visible while the last valid value is preserved. */
export const TimeOnlyInvalid = meta.story({
    args: {
        ariaLabel: 'Session start',
        labelName: 'Session start',
        timeOnly: true,
    },
    tags: ['!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const field = canvas.getByRole('combobox', { name: 'Session start' });
        await userEvent.clear(field);
        await userEvent.type(field, '13.06.2026 08:30');

        await expect(canvas.getByRole('alert')).toHaveTextContent('Enter a valid time.');
    },
});

/** Combine `inline` and `timeOnly` to keep the hour and minute controls visible without opening a dialog. */
export const InlineTime = meta.story({
    args: {
        ariaLabel: 'Session start',
        labelName: 'Session start',
        timeOnly: true,
        inline: true,
        hideLabelName: true,
    },
    play: async ({ canvas, userEvent }) => {
        // No field to open: the steppers are the control, shown in place.
        await expect(canvas.queryByRole('combobox')).toBeNull();
        const hour = canvas.getByRole('textbox', { name: 'Hour' });
        await expect(hour).toHaveValue('08');

        await userEvent.click(canvas.getByRole('button', { name: 'Increment hour' }));
        await expect(hour).toHaveValue('09');
    },
});

/** Set `invalid` to mark an error from your form. Supply the message and reference its ID with `ariaDescribedBy`. */
export const Invalid = meta.story({
    args: {
        invalid: true,
        value: undefined,
    },
});

/** The deadline remains visible while `disabled` prevents typing, clearing the value or opening the calendar. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
});

/** Keep a fixed deadline visible. Disabled days announce their state and the grid has no tab stop. */
export const DisabledInline = meta.story({
    args: { inline: true, disabled: true, dateOnly: true },
    play: async ({ canvas, userEvent, args }) => {
        const grid = canvas.getByRole('grid', { name: 'June 2026' });
        const selected = within(grid).getByRole('gridcell', { selected: true });
        const other = within(grid).getByRole('gridcell', { name: /June 15, 2026/ });
        await expect(other).toHaveAttribute('aria-disabled', 'true');
        await userEvent.click(other);
        await expect(selected).toHaveAttribute('aria-selected', 'true');
        await expect(args.valueChange).not.toHaveBeenCalled();
    },
});

/** Escape dismisses the date picker first and keeps the editor draft in place. */
export const NestedDialog = meta.story({
    tags: ['!dev', '!autodocs'],
    decorators: [moduleMetadata({ imports: [Dialog, DialogContent, DialogTitle, DialogTrigger] })],
    render: (args) => ({
        props: args,
        template: `
            <ng-container uiDialog>
                <button uiDialogTrigger>Edit session</button>
                <div *uiDialogContent>
                    <h2 uiDialogTitle>Edit session</h2>
                    <input aria-label="Session title" />
                    <tumaet-ui-date-picker ${argsToTemplate(args)} />
                </div>
            </ng-container>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        const edit = canvas.getByRole('button', { name: 'Edit session' });
        await userEvent.click(edit);
        const editor = await screen.findByRole('dialog', { name: 'Edit session' });
        const title = within(editor).getByRole('textbox', { name: 'Session title' });
        await userEvent.type(title, 'Tutorial');
        const input = within(editor).getByRole('combobox', { name: 'Deadline' });
        await userEvent.click(input);
        await userEvent.keyboard('{ArrowDown}');
        const calendar = await screen.findByRole('dialog', { name: 'Choose date and time' });
        await waitFor(() => expect(within(calendar).getByRole('gridcell', { selected: true })).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(calendar).not.toBeInTheDocument());
        await waitFor(() => expect(input).toHaveFocus());
        await expect(title).toHaveValue('Tutorial');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(edit).toHaveFocus());
    },
});
