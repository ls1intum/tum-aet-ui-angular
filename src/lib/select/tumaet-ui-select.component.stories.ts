import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fireEvent, fn, screen, waitFor, waitForElementToBeRemoved, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator } from '../../../.storybook/story-decorators';
import { TumAetUiSelectComponent } from './tumaet-ui-select.component';

const languages = [
    { code: 'en', label: 'English' },
    { code: 'de', label: 'German' },
    { code: 'es', label: 'Spanish' },
];

const courses = [
    { id: 1, title: 'Introduction to Software Engineering' },
    { id: 2, title: 'Patterns in Software Engineering' },
    { id: 3, title: 'Project Management' },
    { id: 4, title: 'Statistics for Computer Scientists' },
    { id: 5, title: 'Interactive Learning' },
    { id: 6, title: 'Static Program Analysis' },
];

const firstCourses = courses.slice(0, 3);

@Component({
    selector: 'tumaet-ui-select-server-search-story',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [FormsModule, TumAetUiSelectComponent],
    template: `
        <tumaet-ui-select
            ariaLabel="Course"
            placeholder="Choose a course"
            optionLabel="title"
            optionValue="id"
            [filter]="true"
            [options]="options()"
            (filterTextChange)="search($event)"
            [(ngModel)]="courseId"
        />
    `,
})
class SelectServerSearchStoryComponent {
    protected readonly options = signal(firstCourses);
    protected readonly courseId = signal<number | undefined>(undefined);

    protected search(query: string): void {
        const lowerCaseQuery = query.toLowerCase();
        const matches = query ? courses.filter((course) => course.title.toLowerCase().includes(lowerCaseQuery)) : firstCourses;
        // The trigger shows the label of the selected option, so the selected course stays among the options.
        const selected = courses.find((course) => course.id === this.courseId());
        this.options.set(selected && !matches.includes(selected) ? [selected, ...matches] : matches);
    }
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Select',
    component: TumAetUiSelectComponent,
    args: {
        ariaLabel: 'Course language',
        selectionChange: fn(),
        optionLabel: 'label',
        optionValue: 'code',
        options: languages,
        placeholder: 'Choose a language',
        showClear: true,
    },
    argTypes: {
        size: {
            control: { type: 'inline-radio', labels: { undefined: 'Default' } },
            options: [undefined, 'small', 'large'],
        },
        selectionChange: { control: false },
        filterTextChange: { control: false },
    },
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [FormsModule],
        }),
    ],
});

/** Set `optionLabel="label"` to display language names and `optionValue="code"` to store codes. With `showClear`, clearing the selection writes `undefined`. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TumAetUiSelectComponent } from '@tumaet/ui-angular/select';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [FormsModule, TumAetUiSelectComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<tumaet-ui-select ariaLabel="Course language" placeholder="Choose a language" optionLabel="label" ' +
        'optionValue="code" [options]="languages" [showClear]="true" [(ngModel)]="language" />',
})
export class ExampleComponent {
    readonly languages = [
        { code: 'en', label: 'English' },
        { code: 'de', label: 'German' },
        { code: 'es', label: 'Spanish' },
    ];
    language?: string;
}`,
            },
        },
    },
});

/** Bind a saved code such as `de` to `ngModel` to display German when the form opens. */
export const Selected = meta.story({
    render: (args) => ({
        props: { ...args, language: 'de' },
        template: `<tumaet-ui-select ${argsToTemplate(args)} [(ngModel)]="language" />`,
    }),
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Course language' });
        await userEvent.click(trigger);
        await userEvent.click(await screen.findByRole('option', { name: 'English' }));
        await expect(trigger).toHaveTextContent('English');
        await userEvent.click(trigger);
        await userEvent.click(await screen.findByRole('option', { name: 'German' }));
        await expect(trigger).toHaveTextContent('German');
    },
});

/** Set `optionIcon` to the property holding each icon. Keep the text label beside it in both the list and the selected value. */
export const WithOptionIcons = meta.story({
    render: (args) => ({
        props: { ...args, visibility: 'hidden' },
        template: `<tumaet-ui-select ${argsToTemplate(args)} [(ngModel)]="visibility" />`,
    }),
    args: {
        ariaLabel: 'Visibility',
        optionIcon: 'icon',
        options: [
            { code: 'visible', label: 'Visible', icon: faEye },
            { code: 'hidden', label: 'Hidden', icon: faEyeSlash },
        ],
        placeholder: 'Choose visibility',
    },
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Visibility' });
        await userEvent.click(trigger);
        await userEvent.click(await screen.findByRole('option', { name: 'Visible' }));
        await expect(trigger).toHaveTextContent('Visible');
    },
});

export const SelectsOption = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Course language' });
        await userEvent.click(trigger);

        const listbox = await screen.findByRole('listbox', { name: 'Course language' });
        await expect(trigger).toHaveFocus();
        const listboxRemoved = waitForElementToBeRemoved(listbox);
        await fireEvent.keyDown(trigger, { key: 'End', keyCode: 35 });
        await userEvent.keyboard('{Enter}');

        await expect(trigger).toHaveTextContent('Spanish');
        await expect(args.selectionChange).toHaveBeenCalledWith('es');
        await listboxRemoved;
        await expect(trigger).toHaveFocus();

        await userEvent.tab();
        const clear = canvas.getByRole('button', { name: 'Clear selection' });
        await expect(clear).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(trigger).toHaveFocus();
        await expect(trigger).toHaveTextContent('Choose a language');
        await expect(args.selectionChange).toHaveBeenLastCalledWith(undefined);
        await expect(args.selectionChange).toHaveBeenCalledTimes(2);
    },
});

/** Set `emptyMessage` to describe an empty list. A search with no matches has its own message. */
export const Empty = meta.story({
    args: {
        emptyMessage: 'No languages available',
        options: [],
    },
    tags: ['!autodocs'],
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('combobox', { name: 'Course language' }));
        await waitFor(async () => {
            await expect(await screen.findByText('No languages available')).toBeVisible();
        });
    },
});

/** Enable `filter` to focus a search field when the list opens. It matches any part of a label, so “ish” finds English and Spanish. */
export const Filterable = meta.story({
    args: {
        filter: true,
        options: [
            { code: 'en', label: 'English' },
            { code: 'de', label: 'German' },
            { code: 'es', label: 'Spanish' },
            { code: 'fr', label: 'French' },
            { code: 'it', label: 'Italian' },
            { code: 'pt', label: 'Portuguese' },
        ],
        showClear: false,
    },
    play: async ({ canvas, userEvent, args }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Course language' });
        await userEvent.click(trigger);

        // Focus moves to the search field, so what the user types filters instead of running the typeahead.
        const search = await screen.findByRole('textbox', { name: 'Filter options' });
        await expect(search).toHaveFocus();

        await userEvent.type(search, 'ish');
        const listbox = await screen.findByRole('listbox', { name: 'Course language' });
        await expect(within(listbox).getAllByRole('option')).toHaveLength(2);

        await userEvent.click(within(listbox).getByText('Spanish'));
        await expect(trigger).toHaveTextContent('Spanish');
        await expect(args.selectionChange).toHaveBeenCalledWith('es');
    },
});

/** A search with no matches shows “No matching options”. Clearing the search restores the full list. */
export const FilterWithoutMatches = meta.story({
    args: {
        filter: true,
    },
    tags: ['!autodocs'],
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('combobox', { name: 'Course language' }));
        await userEvent.type(await screen.findByRole('textbox', { name: 'Filter options' }), 'zzz');

        await waitFor(async () => {
            await expect(await screen.findByText('No matching options')).toBeVisible();
        });
    },
});

/** Set `disabled` while language options are loading to prevent users from opening an empty list. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
});

/** Set `optionDisabled="unavailable"` to keep unavailable versions visible. Arrow keys and typeahead skip them, and clicking one leaves the selection unchanged. */
export const WithDisabledOptions = meta.story({
    args: {
        ariaLabel: 'Framework version',
        optionValue: 'version',
        optionDisabled: 'unavailable',
        options: [
            { version: '3.4', label: '3.4 (newest)' },
            { version: '3.3', label: '3.3 (does not accept the policy)', unavailable: true },
            { version: '3.2', label: '3.2' },
        ],
        placeholder: 'Choose a version',
        showClear: false,
    },
    play: async ({ args, canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Framework version' });
        await userEvent.click(trigger);
        const listbox = await screen.findByRole('listbox', { name: 'Framework version' });
        await expect(within(listbox).getByRole('option', { name: '3.3 (does not accept the policy)' })).toHaveAttribute('aria-disabled', 'true');

        // The panel opens on the first option that can be chosen; ArrowDown passes the unavailable one.
        await fireEvent.keyDown(trigger, { key: 'ArrowDown', keyCode: 40 });
        await fireEvent.keyDown(trigger, { key: 'Enter', keyCode: 13 });
        await expect(args.selectionChange).toHaveBeenCalledWith('3.2');
        await waitFor(async () => {
            await expect(trigger).toHaveTextContent('3.2');
        });
    },
});

/**
 * This example simulates a course search. Debounce requests from `filterTextChange`. Closing the list after a search emits an empty query.
 * Restore the first page and keep the selected course in `options` so its label stays visible.
 */
export const ServerSearch = meta.story({
    parameters: {
        controls: { disable: true },
    },
    decorators: [moduleMetadata({ imports: [SelectServerSearchStoryComponent] })],
    render: () => ({ template: '<tumaet-ui-select-server-search-story />' }),
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Course' });
        await userEvent.click(trigger);
        await userEvent.type(await screen.findByRole('textbox', { name: 'Filter options' }), 'stat');

        // Neither course was among the first options; both came from the search.
        const listbox = await screen.findByRole('listbox', { name: 'Course' });
        await waitFor(async () => {
            await expect(
                within(listbox)
                    .getAllByRole('option')
                    .map((option) => option.textContent?.trim()),
            ).toEqual(['Statistics for Computer Scientists', 'Static Program Analysis']);
        });
        await userEvent.click(within(listbox).getByText('Static Program Analysis'));
        // Closing the panel ends the search, and the first courses return with the selected one.
        await waitFor(async () => {
            await expect(trigger).toHaveTextContent('Static Program Analysis');
        });
        await userEvent.click(trigger);
        await waitFor(async () => {
            await expect(within(await screen.findByRole('listbox', { name: 'Course' })).getAllByRole('option')).toHaveLength(4);
        });
    },
});
