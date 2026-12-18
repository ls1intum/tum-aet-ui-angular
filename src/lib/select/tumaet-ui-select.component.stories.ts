import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { expect, fn, screen, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator } from '../../../.storybook/story-decorators';
import { AetSelect, TumAetUiSelectComponent } from './index';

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
    host: { 'data-tumaet': '' },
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

/** Pass a template to `optionIcon`. The trigger and each option pair the same decorative symbol with a visible label. */
export const WithOptionIcons = meta.story({
    render: (args) => ({
        props: { ...args, visibility: 'hidden' },
        template: `
            <ng-template #mark let-option>
                <svg width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M2 12Q12 -3 22 12Q12 27 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    @if (option.code === 'hidden') { <path d="M3 3l18 18" /> }
                </svg>
            </ng-template>
            <tumaet-ui-select ${argsToTemplate(args)} [optionIcon]="mark" [(ngModel)]="visibility" />
        `,
    }),
    args: {
        ariaLabel: 'Visibility',
        options: [
            { code: 'visible', label: 'Visible' },
            { code: 'hidden', label: 'Hidden' },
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

        await screen.findByRole('listbox', { name: 'Course language' });
        await expect(trigger).toHaveFocus();
        const english = await screen.findByRole('option', { name: 'English' });
        await waitFor(() => expect(trigger).toHaveAttribute('aria-activedescendant', english.id));
        // The SDK keeps the live region mounted even when the list has results.
        await expect(screen.getByRole('status').getBoundingClientRect().height).toBe(0);
        await userEvent.keyboard('{End}');
        const spanish = await screen.findByRole('option', { name: 'Spanish' });
        await waitFor(() => expect(trigger).toHaveAttribute('aria-activedescendant', spanish.id));
        await userEvent.keyboard('{Enter}');

        await expect(trigger).toHaveTextContent('Spanish');
        await expect(args.selectionChange).toHaveBeenCalledWith('es');
        await waitFor(() => expect(trigger).toHaveAttribute('aria-expanded', 'false'));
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
        const search = await screen.findByRole('combobox', { name: 'Filter options' });
        await waitFor(() => expect(search).toHaveFocus());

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
        await userEvent.type(await screen.findByRole('combobox', { name: 'Filter options' }), 'zzz');

        await waitFor(async () => {
            await expect(await screen.findByText('No matching options')).toBeVisible();
        });
        await userEvent.clear(screen.getByRole('combobox', { name: 'Filter options' }));
        await screen.findByRole('option', { name: 'English' });
        await waitFor(() => expect(screen.getByRole('status').getBoundingClientRect().height).toBe(0));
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
        const newest = within(listbox).getByRole('option', { name: '3.4 (newest)' });
        await waitFor(() => expect(trigger).toHaveAttribute('aria-activedescendant', newest.id));
        await userEvent.keyboard('{ArrowDown}');
        const older = within(listbox).getByRole('option', { name: '3.2' });
        await waitFor(() => expect(trigger).toHaveAttribute('aria-activedescendant', older.id));
        await userEvent.keyboard('{Enter}');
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
});

export const RestoresSearchResults = ServerSearch.extend({
    tags: ['!dev', '!autodocs', '!manifest'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('combobox', { name: 'Course' });
        await userEvent.click(trigger);
        const search = await screen.findByRole('combobox', { name: 'Filter options' });
        await waitFor(() => expect(search).toHaveFocus());
        const panel = search.closest('[data-slot="select-content"]')!;
        const inset = search.getBoundingClientRect().top - panel.getBoundingClientRect().top;
        await expect(inset).toBeCloseTo(panel.clientTop + parseFloat(getComputedStyle(panel).paddingTop), 0);
        await userEvent.type(search, 'stat');

        // Neither course was among the first options; both came from the search.
        const listbox = await screen.findByRole('listbox', { name: 'Course' });
        await waitFor(async () => {
            await expect(
                within(listbox)
                    .getAllByRole('option')
                    .map((option) => option.textContent?.trim()),
            ).toEqual(['Statistics for Computer Scientists', 'Static Program Analysis']);
        });
        const analysis = within(listbox).getByRole('option', { name: 'Static Program Analysis' });
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(search).toHaveAttribute('aria-activedescendant', analysis.id));
        await userEvent.keyboard('{Enter}');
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

/** Compose the SDK parts directly to submit a string code in a native form. The SDK names the trigger from the label. */
export const NativeParts = meta.story({
    parameters: {
        controls: { disable: true },
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { AetSelect } from '@tumaet/ui-angular/select';

@Component({
    selector: 'app-example',
    imports: [AetSelect],
    host: { 'data-tumaet': '' },
    template: \`
        <form>
            <ng-container uiSelect name="access" defaultValue="team">
                <div uiSelectLabel>Submission access</div>
                <button uiSelectTrigger type="button"><span uiSelectValue></span></button>
                <div *uiSelectContent>
                    <div uiSelectItem value="team">Team only</div>
                    <div uiSelectItem value="course">Entire course</div>
                </div>
            </ng-container>
        </form>
    \`,
})
export class ExampleComponent {}`,
            },
        },
    },
    decorators: [moduleMetadata({ imports: [...AetSelect] })],
    render: () => ({
        template: `
            <form>
                <ng-container uiSelect name="access" defaultValue="team">
                    <div uiSelectLabel>Submission access</div>
                    <button uiSelectTrigger type="button"><span uiSelectValue></span></button>
                    <div *uiSelectContent>
                        <div uiSelectItem value="team">Team only</div>
                        <div uiSelectItem value="course">Entire course</div>
                    </div>
                </ng-container>
            </form>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole<HTMLButtonElement>('combobox', { name: 'Submission access' });
        await userEvent.click(trigger);
        await userEvent.click(await screen.findByRole('option', { name: 'Entire course' }));
        await waitFor(() => expect(trigger).toHaveTextContent('Entire course'));
        await expect(new FormData(trigger.form!).get('access')).toBe('course');
    },
});
