import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator } from '../../../.storybook/story-decorators';
import { TumAetUiFormFieldComponent } from './tumaet-ui-form-field.component';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';
import { TumAetUiSelectComponent } from '../select/tumaet-ui-select.component';

interface FormFieldStoryArgs {
    label: string;
    required: boolean;
    hint?: string;
    invalid: boolean;
    error?: string;
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Form Field',
    component: TumAetUiFormFieldComponent,
    decorators: [moduleMetadata({ imports: [TumAetUiInputDirective, TumAetUiSelectComponent] }), formStoryDecorator],
    args: {
        label: 'Login',
        required: false,
        hint: undefined,
        invalid: false,
        error: 'Enter a login',
    },
    render: (args: FormFieldStoryArgs) => ({
        props: args,
        template: `
            <tumaet-ui-form-field ${argsToTemplate(args)} style="width: min(24rem, 100%);">
                <input tumAetUiInput placeholder="ab12cde" [required]="required" />
            </tumaet-ui-form-field>
        `,
    }),
});

/** The label belongs to the field. Bind required on the input as well as the field so the browser knows when a value is mandatory. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TumAetUiFormFieldComponent } from '@tumaet/ui-angular/form-field';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiFormFieldComponent, TumAetUiInputDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<tumaet-ui-form-field label="Login">' +
        '<input tumAetUiInput placeholder="ab12cde" />' +
        '</tumaet-ui-form-field>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

export const Required = meta.story({
    args: { required: true },
});

export const WithHint = meta.story({
    args: { hint: 'Your TUM identifier, for example ab12cde.' },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('textbox', { name: 'Login' })).toHaveAccessibleDescription('Your TUM identifier, for example ab12cde.');
    },
});

export const Invalid = meta.story({
    args: { invalid: true, required: true },
    play: async ({ canvas }) => {
        const input = canvas.getByRole('textbox', { name: 'Login' });
        await expect(input).toBeRequired();
        await expect(input).toHaveAttribute('aria-invalid', 'true');
        await expect(input).toHaveAccessibleDescription('Enter a login');
    },
});

/** The field supplies the label target. Use its text for the popup name too. */
export const WrappingASelect = meta.story({
    args: { label: 'Language', error: 'Pick a language' },
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByText('Language'));
        await expect(canvas.getByRole('combobox', { name: 'Language' })).toHaveFocus();
    },
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-form-field ${argsToTemplate(args)} style="width: min(24rem, 100%);">
                <tumaet-ui-select [ariaLabel]="label" [options]="['English', 'German']" placeholder="Select a language" [required]="required" />
            </tumaet-ui-form-field>
        `,
    }),
});
