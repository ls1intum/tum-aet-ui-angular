import { FormsModule } from '@angular/forms';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, fn, screen, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator } from '../../../.storybook/story-decorators';
import { TumAetUiFormFieldComponent } from '../form-field/tumaet-ui-form-field.component';
import { TumAetUiChipComponent } from '../chip/tumaet-ui-chip.component';
import { TumAetUiMultiSelectComponent } from './tumaet-ui-multi-select.component';

const eventTypes = [
    { code: 'lectures', label: 'Lectures' },
    { code: 'exercises', label: 'Exercises' },
    { code: 'tutorials', label: 'Tutorials' },
    { code: 'exams', label: 'Exams' },
];

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Multi Select',
    component: TumAetUiMultiSelectComponent,
    args: {
        ariaLabel: 'Event types',
        selectionChange: fn(),
        optionLabel: 'label',
        optionValue: 'code',
        options: eventTypes,
        placeholder: 'Choose event types',
    },
    argTypes: {
        size: {
            control: 'inline-radio',
            options: [undefined, 'small', 'large'],
        },
        selectionChange: { control: false },
    },
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [FormsModule],
        }),
    ],
});

/** Use Space to toggle each highlighted event type, then Escape to leave the list. The form stores codes while the field displays labels. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TumAetUiMultiSelectComponent } from '@tumaet/ui-angular/multi-select';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [FormsModule, TumAetUiMultiSelectComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<tumaet-ui-multi-select ariaLabel="Event types" placeholder="Choose event types" optionLabel="label" ' +
        'optionValue="code" [options]="types" [(ngModel)]="selected" />',
})
export class ExampleComponent {
    readonly types = [
        { code: 'lectures', label: 'Lectures' },
        { code: 'exercises', label: 'Exercises' },
        { code: 'tutorials', label: 'Tutorials' },
        { code: 'exams', label: 'Exams' },
    ];
    selected: string[] = [];
}`,
            },
        },
    },
});

/** One label names the field and the popup. Clicking the visible label focuses the combobox. */
export const WithFormField = meta.story({
    decorators: [moduleMetadata({ imports: [TumAetUiFormFieldComponent] })],
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-form-field [label]="ariaLabel">
                <tumaet-ui-multi-select ${argsToTemplate(args)} />
            </tumaet-ui-form-field>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByText('Event types'));
        const trigger = canvas.getByRole('combobox', { name: 'Event types' });
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        const listbox = await screen.findByRole('listbox', { name: 'Event types' });
        const removed = waitForElementToBeRemoved(listbox);
        await userEvent.keyboard('{Escape}');
        await removed;
        await expect(trigger).toHaveFocus();
    },
});

/** Edit a saved selection without closing the list between choices. */
export const ChoosesSeveralOptions = meta.story({
    render: (args) => ({
        props: { ...args, selected: ['lectures', 'exams'] },
        template: `<tumaet-ui-multi-select ${argsToTemplate(args)} [(ngModel)]="selected" />`,
    }),
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Event types' });
        await userEvent.click(trigger);
        const lectures = await screen.findByRole('option', { name: 'Lectures' });
        const exams = await screen.findByRole('option', { name: 'Exams' });
        await expect(lectures).toHaveAttribute('aria-selected', 'true');
        await expect(exams).toHaveAttribute('aria-selected', 'true');
        await userEvent.click(lectures);
        await userEvent.click(exams);
        await expect(args.selectionChange).toHaveBeenLastCalledWith([]);
        await userEvent.click(lectures);
        await userEvent.click(await screen.findByRole('option', { name: 'Exams' }));

        await expect(trigger).toHaveTextContent('Lectures, Exams');
        await expect(args.selectionChange).toHaveBeenLastCalledWith(['lectures', 'exams']);
        await expect(await screen.findByRole('listbox', { name: 'Event types' })).toHaveAttribute('aria-multiselectable', 'true');
    },
});

export const CountsBeyondTheLabelLimit = meta.story({
    args: { maxSelectedLabels: 1 },
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Event types' });
        await userEvent.click(trigger);
        await userEvent.click(await screen.findByRole('option', { name: 'Lectures' }));
        await userEvent.click(await screen.findByRole('option', { name: 'Exercises' }));

        await expect(trigger).toHaveTextContent('2 selected');
    },
});

export const KeyboardInteraction = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Event types' });
        await userEvent.tab();
        await expect(trigger).toHaveFocus();

        // ArrowDown opens the panel on the first option, and focus stays on the trigger while the arrows move through the options.
        await userEvent.keyboard('{ArrowDown}');
        const listbox = await screen.findByRole('listbox', { name: 'Event types' });
        // The list key manager reads keyCode, which the simulated key press leaves unset.
        await fireEvent.keyDown(trigger, { key: 'ArrowDown', keyCode: 40 });
        const exercises = within(listbox).getByRole('option', { name: 'Exercises' });
        await waitFor(() => expect(trigger).toHaveAttribute('aria-activedescendant', exercises.id));
        await userEvent.keyboard(' ');
        await expect(args.selectionChange).toHaveBeenLastCalledWith(['exercises']);
        // The panel stays open for further choices once it has faded in.
        await waitFor(() => expect(listbox).toBeVisible());

        const listboxRemoved = waitForElementToBeRemoved(listbox);
        await userEvent.keyboard('{Escape}');
        await listboxRemoved;
        await expect(trigger).toHaveFocus();
        await expect(trigger).toHaveTextContent('Exercises');
        await expect(trigger).not.toHaveAttribute('aria-activedescendant');
    },
});

/**
 * `outlined` matches the outlined buttons of a toolbar. A `#selectedItems` template replaces the summary in the trigger, here with a
 * chip for each chosen event type.
 */
export const Outlined = meta.story({
    args: { variant: 'outlined', size: 'small' },
    decorators: [moduleMetadata({ imports: [TumAetUiChipComponent] })],
    render: (args) => ({
        props: { ...args, selected: ['lectures', 'exams'] },
        template: `
            <tumaet-ui-multi-select ${argsToTemplate(args)} [(ngModel)]="selected">
                <ng-template #selectedItems let-chosen>
                    @for (option of chosen; track option.code) {
                        <tumaet-ui-chip size="small" [label]="option.label" />
                    }
                </ng-template>
            </tumaet-ui-multi-select>
        `,
    }),
});
