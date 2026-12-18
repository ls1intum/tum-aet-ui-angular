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
            control: { type: 'inline-radio', labels: { undefined: 'Default' } },
            options: [undefined, 'small', 'large'],
        },
        valueChange: { control: false },
    },
    parameters: {
        layout: 'padded',
        docs: { source: { code: '' } },
    },
});

/** Bind `[(value)]` to filter as the user types. If each change starts a request, debounce the search in your application. */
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

/** Restore a saved term through `value`. Clear search empties the field and returns focus to it. */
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

/** Use `size="small"` to align the field with small buttons in a toolbar. */
export const Small = meta.story({
    args: {
        size: 'small',
        value: 'Garching',
    },
});

/** Disabling the field also disables Clear search, so the current term stays visible. */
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
