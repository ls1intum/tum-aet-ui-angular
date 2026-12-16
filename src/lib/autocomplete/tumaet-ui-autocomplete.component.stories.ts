import { FormsModule } from '@angular/forms';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, screen, waitForElementToBeRemoved } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator } from '../../../.storybook/story-decorators';
import { TumAetUiAutoCompleteComponent } from './tumaet-ui-autocomplete.component';

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Autocomplete',
    component: TumAetUiAutoCompleteComponent,
    args: {
        ariaLabel: 'Assignee',
        searchRequested: fn(),
        completeOnFocus: true,
        debounceMs: 0,
        emptyMessage: 'No matching people',
        optionSelected: fn(),
        optionRemoved: fn(),
        placeholder: 'Search people',
        suggestions: ['Ada Lovelace', 'Grace Hopper', 'Margaret Hamilton'],
    },
    argTypes: {
        debounceMs: { control: { type: 'number', min: 0, step: 50 } },
        minLength: { control: { type: 'number', min: 0, step: 1 } },
        optionTemplate: { control: false },
        searchRequested: { control: false },
        optionSelected: { control: false },
        optionRemoved: { control: false },
    },
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [FormsModule],
        }),
    ],
});

/** `completeOnFocus` offers suggestions before the user types. The preview keeps a fixed list. The code example filters it using the query from `searchRequested`. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TumAetUiAutoCompleteComponent } from '@tumaet/ui-angular/autocomplete';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiAutoCompleteComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<tumaet-ui-autocomplete ariaLabel="Assignee" placeholder="Search people" [completeOnFocus]="true" ' +
        '[debounceMs]="0" [suggestions]="matches()" (searchRequested)="search($event.query)" />',
})
export class ExampleComponent {
    private readonly people = ['Ada Lovelace', 'Grace Hopper', 'Margaret Hamilton'];
    readonly matches = signal(this.people);

    search(query: string): void {
        const term = query.trim().toLowerCase();
        this.matches.set(this.people.filter(name => name.toLowerCase().includes(term)));
    }
}`,
            },
        },
    },
});

export const SelectsSuggestion = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const input = canvas.getByRole('combobox', { name: 'Assignee' });
        await userEvent.click(input);
        await expect(args.searchRequested).toHaveBeenCalledWith({ originalEvent: expect.any(FocusEvent), query: '' });
        await expect(getComputedStyle(input.parentElement!).outlineWidth).toBe('2px');

        const listbox = await screen.findByRole('listbox', { name: 'Assignee' });
        const listboxRemoved = waitForElementToBeRemoved(listbox);
        await userEvent.keyboard('{ArrowDown}{Enter}');

        await expect(input).toHaveValue('Ada Lovelace');
        await expect(args.optionSelected).toHaveBeenCalledWith({ originalEvent: expect.any(KeyboardEvent), value: 'Ada Lovelace' });
        await listboxRemoved;
        await expect(input).toHaveFocus();
        await expect(input).toHaveAttribute('aria-expanded', 'false');
    },
});

/** Set `emptyMessage` to explain an empty list. The message also appears while the panel is open and a search is pending with no suggestions. */
export const NoResults = meta.story({
    args: {
        suggestions: [],
    },
    tags: ['!autodocs'],
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('combobox', { name: 'Assignee' }));
        await expect(await screen.findByText('No matching people')).toBeVisible();
    },
});

/** Bind an array to show each assignee as a removable chip. Backspace in the empty input removes the last chip. */
export const Multiple = meta.story({
    args: {
        multiple: true,
    },
    render: (args) => ({
        props: {
            ...args,
            selected: ['Ada Lovelace'],
        },
        template: `
            <tumaet-ui-autocomplete
                ${argsToTemplate(args)}
                [ngModel]="selected"
            />
        `,
    }),
});

/** Disabling the field prevents new search requests and keeps the suggestion list closed. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
    play: async ({ args, canvas }) => {
        const input = canvas.getByRole('combobox', { name: 'Assignee' });
        await expect(input).toBeDisabled();
        await expect(args.searchRequested).not.toHaveBeenCalled();
    },
});
