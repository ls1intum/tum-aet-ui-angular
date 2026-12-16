import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiSearchFieldComponent } from './tumaet-ui-search-field.component';

const meta = preview.meta({
    title: 'Forms/Search Field',
    component: TumAetUiSearchFieldComponent,
    args: {
        value: '',
        valueChange: fn(),
        disabled: false,
    },
    argTypes: {
        size: {
            control: 'inline-radio',
            options: [undefined, 'small', 'large'],
        },
        valueChange: { control: false },
    },
    parameters: {
        layout: 'padded',
        docs: { source: { code: '' } },
    },
});

/** Type a course name and activate Clear search to return focus to the field. The value changes on every keystroke. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TumAetUiSearchFieldComponent } from '@tumaet/ui-angular/search-field';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiSearchFieldComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: '<tumaet-ui-search-field [(value)]="query" />',
})
export class ExampleComponent {
    readonly query = signal('');
}`,
            },
        },
    },
});

export const WithTerm = meta.story({
    args: {
        value: 'Tue-1-Mu-1',
    },
});

export const ClearWithKeyboard = meta.story({
    tags: ['!dev', '!autodocs'],
    args: { value: 'Garching' },
    play: async ({ args, canvas, userEvent }) => {
        const field = canvas.getByRole('searchbox', { name: 'Search' });
        await userEvent.tab();
        await expect(field).toHaveFocus();
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'Clear search' })).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(field).toHaveFocus();
        await expect(field).toHaveValue('');
        await expect(args.valueChange).toHaveBeenLastCalledWith('');
    },
});

/** Matches the height of `size="small"` buttons, as in a page's title bar. */
export const Small = meta.story({
    args: {
        size: 'small',
        value: 'Garching',
    },
});

export const Disabled = meta.story({
    args: {
        value: 'Munich',
        disabled: true,
    },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('searchbox', { name: 'Search' })).toBeDisabled();
        await expect(canvas.getByRole('button', { name: 'Clear search' })).toBeDisabled();
    },
});
