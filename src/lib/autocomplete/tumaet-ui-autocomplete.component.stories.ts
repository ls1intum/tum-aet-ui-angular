import { AsyncPipe } from '@angular/common';
import { signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import { Subject, map, startWith, switchMap, timer } from 'rxjs';
import { expect, fn, screen, waitFor } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiAutoCompleteComponent, type TumAetUiAutoCompleteSearchEvent } from './tumaet-ui-autocomplete.component';

const people = ['Ada Lovelace', 'Grace Hopper', 'Margaret Hamilton'];
const tutors = [
    { account: { login: 'ada' }, name: 'Ada Lovelace', group: 'Tuesday · 10:00' },
    { account: { login: 'margaret' }, name: 'Margaret Hamilton', group: 'Friday · 09:00 · Full', unavailable: true },
    { account: { login: 'grace' }, name: 'Grace Hopper', group: 'Thursday · 14:00' },
];

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Autocomplete',
    component: TumAetUiAutoCompleteComponent,
    args: {
        searchRequested: fn(),
        completeOnFocus: true,
        debounceMs: 300,
        emptyMessage: 'No matching people',
        optionSelected: fn(),
        optionRemoved: fn(),
        placeholder: 'Search people',
        suggestions: people,
    },
    argTypes: {
        debounceMs: { control: { type: 'number', min: 0, step: 50 } },
        minLength: { control: { type: 'number', min: 0, step: 1 } },
        optionTemplate: { control: false },
        itemToValue: { control: false },
        searchRequested: { control: false },
        optionSelected: { control: false },
        optionRemoved: { control: false },
    },
    decorators: [formStoryDecorator, moduleMetadata({ imports: [AsyncPipe, ReactiveFormsModule] })],
    render: (args) => {
        const matches = signal(args.suggestions);
        return {
            props: {
                ...args,
                fieldId: args.inputId ?? storyId('assignee'),
                matches,
                filterRoster: (event: TumAetUiAutoCompleteSearchEvent) => {
                    args.searchRequested?.(event);
                    const term = event.query.trim().toLowerCase();
                    matches.set(args.suggestions?.filter((name) => typeof name === 'string' && name.toLowerCase().includes(term)));
                },
            },
            template: `
                <label [for]="fieldId" [id]="fieldId + '-label'">Assignee</label>
                <tumaet-ui-autocomplete
                    [inputId]="fieldId"
                    [suggestions]="matches()"
                    (searchRequested)="filterRoster($event)"
                    ${argsToTemplate(args, { exclude: ['inputId', 'suggestions', 'searchRequested'] })}
                />
            `,
        };
    },
});

/** The label identifies the assignee after the placeholder disappears. Type part of a name to filter the roster. Escape keeps the text without selecting a person. */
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
    template: \`
        <label for="assignee" id="assignee-label">Assignee</label>
        <tumaet-ui-autocomplete
            inputId="assignee"
            placeholder="Search people"
            emptyMessage="No matching people"
            completeOnFocus
            [suggestions]="matches()"
            (searchRequested)="search($event.query)"
        />
    \`,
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

Default.test('selects the highlighted suggestion from the keyboard', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const input = canvas.getByRole('combobox', { name: 'Assignee' });
    await userEvent.click(canvas.getByText('Assignee'));
    await expect(input).toHaveFocus();
    const list = await screen.findByRole('listbox', { name: 'Assignee' });
    await waitFor(async () => {
        const popup = list.getBoundingClientRect();
        const field = input.getBoundingClientRect();
        await expect(popup.width).toBeGreaterThan(field.width * 0.9);
        await expect(popup.top >= field.bottom || popup.bottom <= field.top).toBe(true);
    });
    await userEvent.keyboard('g{Escape}');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    await expect(input).toHaveFocus();
    await expect(input).toHaveValue('g');
    await userEvent.keyboard('ra');
    await waitFor(() => expect(screen.queryAllByRole('option')).toHaveLength(1), { timeout: 3000 });
    const match = screen.getByRole('option', { name: 'Grace Hopper' });
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveAttribute('aria-activedescendant', match.id);
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
    await expect(input).toHaveValue('Grace Hopper');
    await expect(args.optionSelected).toHaveBeenCalledWith({ originalEvent: expect.any(KeyboardEvent), value: 'Grace Hopper' });
    await expect(input).toHaveFocus();
});

/** Explain an empty result without offering the message as a selectable row. */
export const NoResults = meta.story({
    args: { suggestions: [] },
});

NoResults.test('explains when no people match', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: 'Assignee' }));
    await waitFor(() => expect(screen.getByText('No matching people')).toBeVisible());
    await expect(screen.queryByRole('option')).not.toBeInTheDocument();
});

/** Search by name or session. Each lookup returns fresh objects. Use `[itemToValue]="tutorLogin"` to match tutors by account login after a refresh. Selected tutors and full sessions stay disabled. */
export const Multiple = meta.story({
    args: {
        multiple: true,
        placeholder: 'Name or session',
        optionLabel: 'name',
        optionDisabled: 'unavailable',
        suggestions: tutors,
        completeOnFocus: false,
    },
    render: (args) => {
        const searches = new Subject<string>();
        const matches = searches.pipe(
            switchMap((query) =>
                timer(200).pipe(
                    map(() => tutors.filter((tutor) => (tutor.name + ' ' + tutor.group).toLowerCase().includes(query.trim().toLowerCase())).map((tutor) => ({ ...tutor }))),
                    startWith(null),
                ),
            ),
        );
        return {
            props: {
                ...args,
                fieldId: storyId('tutors'),
                matches,
                searches,
                tutorLogin: (tutor: (typeof tutors)[number]) => tutor.account.login,
                reviewers: new FormControl([tutors[0]], { nonNullable: true }),
            },
            template: `
                <label [for]="fieldId" [id]="fieldId + '-label'">Review tutors</label>
                <ng-template #tutorRow let-tutor>
                    <div class="tumaet:flex tumaet:flex-col">
                        <span>{{ tutor.name }}</span>
                        <span class="tumaet:text-sm tumaet:text-muted">{{ tutor.group }}</span>
                    </div>
                </ng-template>
                @let results = matches | async;
                <tumaet-ui-autocomplete
                    [inputId]="fieldId"
                    [formControl]="reviewers"
                    [itemToValue]="tutorLogin"
                    [suggestions]="results ?? []"
                    [emptyMessage]="results === null ? 'Finding tutors…' : emptyMessage"
                    [optionTemplate]="tutorRow"
                    (searchRequested)="searches.next($event.query); searchRequested($event)"
                    ${argsToTemplate(args, { exclude: ['inputId', 'suggestions', 'searchRequested', 'optionTemplate', 'emptyMessage', 'itemToValue'] })}
                />
            `,
        };
    },
});

Multiple.test('removes a selected person', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent, args }) => {
    const input = canvas.getByRole('combobox', { name: 'Review tutors' });
    await userEvent.click(input);
    await userEvent.keyboard('day');
    const picked = await screen.findByRole('option', { name: /Ada Lovelace.*Tuesday/ }, { timeout: 3000 });
    const full = screen.getByRole('option', { name: /Margaret Hamilton.*Full/ });
    const available = screen.getByRole('option', { name: /Grace Hopper.*Thursday/ });
    await expect(picked).toHaveAttribute('aria-selected', 'true');
    await expect(picked).toHaveAttribute('aria-disabled', 'true');
    await expect(full).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(picked);
    await expect(args.optionRemoved).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveAttribute('aria-activedescendant', available.id);
    await userEvent.keyboard('{Enter}');
    await expect(args.optionSelected).toHaveBeenCalledOnce();
    await expect(args.optionSelected).toHaveBeenCalledWith(expect.objectContaining({ value: tutors[2] }));
    await expect(await canvas.findByRole('button', { name: 'Remove Grace Hopper' })).toBeVisible();
    await expect(input).toHaveFocus();
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(canvas.queryByRole('button', { name: 'Remove Grace Hopper' })).not.toBeInTheDocument());
    await expect(args.optionRemoved).toHaveBeenCalledWith(expect.objectContaining({ value: tutors[2] }));
});

/** A disabled field accepts neither focus nor search requests. */
export const Disabled = meta.story({
    args: { disabled: true },
});

Disabled.test('prevents searching when disabled', { tags: ['!dev', '!manifest'] }, async ({ args, canvas }) => {
    await expect(canvas.getByRole('combobox', { name: 'Assignee' })).toBeDisabled();
    await expect(args.searchRequested).not.toHaveBeenCalled();
});
