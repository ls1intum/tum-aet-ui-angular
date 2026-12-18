import { FormsModule } from '@angular/forms';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, waitFor } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiRadioButtonComponent, TumAetUiRadioButtonSelectEvent } from './tumaet-ui-radio-button.component';

interface RadioOption {
    label: string;
    value: string;
}

interface RadioButtonStoryArgs {
    legend: string;
    options: readonly RadioOption[];
    selectedValue: string | undefined;
    disabled: boolean;
    selected: (event: TumAetUiRadioButtonSelectEvent) => void;
}

const OPTIONS: readonly RadioOption[] = [
    { label: 'Daily', value: 'daily' },
    { label: 'Weekly', value: 'weekly' },
    { label: 'Never', value: 'never' },
];

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Radio Button',
    component: TumAetUiRadioButtonComponent,
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [FormsModule],
        }),
    ],
    args: {
        legend: 'Email summary',
        options: OPTIONS,
        selectedValue: 'weekly',
        disabled: false,
        selected: fn(),
    },
    argTypes: {
        name: { control: false },
        inputId: { control: false },
        ariaLabel: { control: false },
        value: { control: false },
        checked: { control: false },
        options: {
            control: false,
        },
        selectedValue: {
            control: 'inline-radio',
            options: OPTIONS.map((option) => option.value),
        },
        selected: {
            control: false,
        },
    },
    render: (args: RadioButtonStoryArgs) => {
        return {
            props: { ...args, groupId: storyId('email-summary') },
            template: `
                <form>
                    <fieldset>
                        <legend>{{ legend }}</legend>
                        @for (option of options; track option.value) {
                            <label>
                                <tumaet-ui-radio-button
                                    [name]="groupId"
                                    [value]="option.value"
                                    [ngModel]="selectedValue"
                                    (ngModelChange)="selectedValue = $event"
                                    [ngModelOptions]="{ standalone: true }"
                                    [disabled]="disabled"
                                    (selected)="selected($event)"
                                />
                                {{ option.label }}
                            </label>
                        }
                    </fieldset>
                </form>
            `,
        };
    },
});

/** Group the options with a shared `name` and bind them to one `ngModel` property. The legend names the group. Tab enters at the selected radio and the arrow keys change the choice. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TumAetUiRadioButtonComponent } from '@tumaet/ui-angular/radio-button';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [FormsModule, TumAetUiRadioButtonComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<form>' +
        '<fieldset>' +
        '<legend>Email summary</legend>' +
        '@for (option of options; track option.value) {' +
        '<label>' +
        '<tumaet-ui-radio-button name="summary" [value]="option.value" ' +
        '[(ngModel)]="frequency" /> {{ option.label }}' +
        '</label>' +
        '}' +
        '</fieldset>' +
        '</form>',
})
export class ExampleComponent {
    readonly options = [
        { value: 'daily', label: 'Daily' },
        { value: 'weekly', label: 'Weekly' },
        { value: 'never', label: 'Never' },
    ];
    frequency = 'weekly';
}`,
            },
        },
    },
});

export const Selection = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        await expect(canvas.getByRole('group', { name: 'Email summary' })).toBeVisible();
        const weekly = canvas.getByRole('radio', { name: 'Weekly' });
        await expect(weekly).toBeChecked();
        await userEvent.tab();
        await expect(weekly).toHaveFocus();
        await userEvent.keyboard('{ArrowLeft}');
        await expect(canvas.getByRole('radio', { name: 'Daily' })).toHaveFocus();
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'Daily' })).toBeChecked());
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'Weekly' })).not.toBeChecked());

        await userEvent.click(canvas.getByRole('radio', { name: 'Never' }));
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'Never' })).toBeChecked());
        await waitFor(() => expect(canvas.getByRole('radio', { name: 'Daily' })).not.toBeChecked());
        const radios = ['Daily', 'Weekly', 'Never'].map((name) => canvas.getByRole('radio', { name }));
        await waitFor(async () => {
            const backgrounds = radios.map((radio) => getComputedStyle(radio.nextElementSibling!).backgroundColor);
            await expect(backgrounds[0]).toBe(backgrounds[1]);
            await expect(backgrounds[2]).not.toBe(backgrounds[0]);
        });
        await expect(args.selected).toHaveBeenCalledWith(expect.objectContaining({ value: 'daily' }));
    },
});

/** Disable every option to keep the current frequency visible while preventing changes. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
    play: async ({ canvas }) => {
        for (const name of ['Daily', 'Weekly', 'Never']) {
            await expect(canvas.getByRole('radio', { name })).toBeDisabled();
        }
    },
});

/**
 * A radio button keeps its round shape when the row around it runs out of room.
 * <p>
 * Flex items shrink by default, and the control has a fixed height but no shrink floor, so a long label in a narrow row
 * used to squeeze it into an oval. Zooming the page reproduces it the same way, because that is what shrinks the space
 * the label has to fit in. The row below is deliberately too narrow for its label.
 */
export const StaysRoundInATightRow = meta.story({
    tags: ['!dev', '!autodocs'],
    render: (args) => ({
        props: { ...args, fixtureId: storyId('radio') },
        template: `
            <div style="display: flex; align-items: center; gap: 8px; width: 120px;">
                <tumaet-ui-radio-button [inputId]="fixtureId + '-tight'" [name]="fixtureId + '-tight'" value="tight" data-testid="tight-radio-button" />
                <label [for]="fixtureId + '-tight'">A label far too long to fit beside the control in this row</label>
            </div>
        `,
    }),
    play: async ({ canvas }) => {
        const radioButton = canvas.getByTestId('tight-radio-button');
        const { width, height } = radioButton.getBoundingClientRect();

        await expect(width).toBeGreaterThan(0);
        await expect(width).toBeCloseTo(height, 1);
    },
});

/**
 * A selected radio button still shows its dot where the spacing token does not reach.
 * <p>
 * The indicator has no content of its own, so an invalid `calc()` leaves both dimensions at auto, which is zero. The
 * ring would still render and the control would look unselected while being selected, which is worse than a wrong size:
 * the state the user is looking at would be wrong.
 */
export const ShowsTheSelectedDotWithoutTheSpacingToken = meta.story({
    tags: ['!dev', '!autodocs'],
    render: (args) => ({
        props: { ...args, fixtureId: storyId('radio') },
        template: `
            <div style="--tumaet-ui-spacing: initial; display: flex; align-items: center; gap: 8px;">
                <tumaet-ui-radio-button
                    [inputId]="fixtureId + '-untokened'"
                    [name]="fixtureId + '-untokened'"
                    value="picked"
                    ngModel="picked"
                    [ngModelOptions]="{ standalone: true }"
                    data-testid="untokened-radio-button"
                />
                <label [for]="fixtureId + '-untokened'">Selected in a context that carries no spacing token</label>
            </div>
        `,
    }),
    play: async ({ canvas }) => {
        const radioButton = canvas.getByTestId('untokened-radio-button');
        const host = radioButton.getBoundingClientRect();
        const indicator = radioButton.querySelector('.tumaet-ui-radio-button-icon')!.getBoundingClientRect();

        await expect(host.width, 'the ring is round').toBeCloseTo(host.height, 1);
        await expect(indicator.width, 'the dot has a size').toBeGreaterThan(0);
        await expect(indicator.width, 'the dot is round').toBeCloseTo(indicator.height, 1);
        await expect(indicator.width, 'the dot fits inside the ring').toBeLessThan(host.width);
    },
});
