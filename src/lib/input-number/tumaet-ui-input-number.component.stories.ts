import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiInputGroupAddonComponent } from '../input-group/tumaet-ui-input-group-addon.component';
import { TumAetUiInputGroupComponent } from '../input-group/tumaet-ui-input-group.component';
import { TumAetUiInputNumberComponent } from './tumaet-ui-input-number.component';

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Input Number',
    component: TumAetUiInputNumberComponent,
    args: {
        ariaLabel: 'Capacity',
        fluid: true,
        locale: 'en-US',
        max: 5000,
        min: 1,
        placeholder: 'Capacity',
        showButtons: true,
        step: 1,
        useGrouping: true,
    },
    argTypes: {
        locale: { control: 'select', options: ['en-US', 'de-DE', 'fr-FR'] },
        maxFractionDigits: { control: { type: 'number', min: 0, max: 6, step: 1 } },
        step: { control: { type: 'number', min: 0.1 } },
    },
    decorators: [formStoryDecorator],
});

/** With `locale="en-US"`, a capacity of 1234 displays as 1,234. Arrow Up and Arrow Down adjust the value by `step` within the allowed range. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TumAetUiInputNumberComponent } from '@tumaet/ui-angular/input-number';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [FormsModule, TumAetUiInputNumberComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<tumaet-ui-input-number ariaLabel="Capacity" placeholder="Capacity" locale="en-US" [min]="1" ' +
        '[max]="5000" [showButtons]="true" [fluid]="true" [(ngModel)]="capacity" />',
})
export class ExampleComponent {
    capacity?: number;
}`,
            },
        },
    },
});

Default.test('formats the typed number before stepping', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('spinbutton', { name: 'Capacity' });
    await userEvent.type(input, '1234');
    await expect(input).toHaveValue('1,234');
    await userEvent.keyboard('{ArrowUp}');
    await expect(input).toHaveValue('1,235');
    await expect(input).toHaveAttribute('aria-valuenow', '1235');
});

/** Use `prefix` and `suffix` to put the number in context. Only the number of weeks goes into the form value. */
export const WithAffixes = meta.story({
    args: {
        ariaLabel: 'Repetition frequency',
        max: 48,
        placeholder: undefined,
        prefix: 'every ',
        suffix: ' week(s)',
    },
});

WithAffixes.test('separates the displayed units from the numeric value', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const field = canvas.getByRole('spinbutton', { name: 'Repetition frequency' });
    await userEvent.type(field, '12');
    await expect(field).toHaveValue('every 12 week(s)');
    await expect(field).toHaveAttribute('aria-valuenow', '12');
});

/** Place the unit in a group addon to keep it visible even when the number is empty. Connect the label to the inner input with `inputId`. */
export const InInputGroup = meta.story({
    parameters: { controls: { exclude: ['inputId', 'ariaDescribedBy'] } },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiInputGroupComponent, TumAetUiInputGroupAddonComponent],
        }),
    ],
    args: {
        ariaLabel: undefined,
        min: 0,
    },
    render: (args) => ({
        props: { ...args, fieldId: storyId('grouped-capacity') },
        template: `
            <label [for]="fieldId">Capacity</label>
            <tumaet-ui-input-group>
                <tumaet-ui-input-group-addon>#</tumaet-ui-input-group-addon>
                <tumaet-ui-input-number [inputId]="fieldId" [ariaDescribedBy]="fieldId + '-help'" ${argsToTemplate(args, { exclude: ['inputId', 'ariaDescribedBy'] })} />
                <tumaet-ui-input-group-addon>places</tumaet-ui-input-group-addon>
            </tumaet-ui-input-group>
            <small [id]="fieldId + '-help'">Maximum tutorial group size</small>
        `,
    }),
});

/** Disabling the field prevents both typing and changes through the step buttons. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
});
