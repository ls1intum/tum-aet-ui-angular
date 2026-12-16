import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import preview from '../../.storybook/preview';
import { expect, waitFor } from 'storybook/test';
import { TumAetUiEmptyStateComponent } from '../lib/empty-state/tumaet-ui-empty-state.component';
import { TumAetUiSearchFieldComponent } from '../lib/search-field/tumaet-ui-search-field.component';
import { TumAetUiTagComponent } from '../lib/tag/tumaet-ui-tag.component';

const exercises = [
    { title: 'Graph traversal', kind: 'Programming', status: 'Due soon', severity: 'warn' },
    { title: 'Sorting algorithms', kind: 'Quiz', status: 'Submitted', severity: 'success' },
    { title: 'Network protocols', kind: 'Written', status: 'In progress', severity: 'info' },
] as const;

@Component({
    selector: 'tumaet-ui-exercise-search-example',
    imports: [TumAetUiSearchFieldComponent, TumAetUiTagComponent, TumAetUiEmptyStateComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        <section aria-label="Course exercises">
            <header>
                <h2>Exercises</h2>
                <span role="status" aria-atomic="true">{{ matches().length }} of {{ total }} exercises</span>
            </header>
            <tumaet-ui-search-field [(value)]="term" placeholder="Search exercises" ariaLabel="Search exercises" />
            @if (matches().length) {
                <ul role="list">
                    @for (exercise of matches(); track exercise.title) {
                        <li>
                            <div>
                                <strong>{{ exercise.title }}</strong>
                                <span>{{ exercise.kind }}</span>
                            </div>
                            <tumaet-ui-tag [value]="exercise.status" [severity]="exercise.severity" />
                        </li>
                    }
                </ul>
            } @else {
                <tumaet-ui-empty-state [title]="'No matching exercises'" description="Try a shorter title or clear the search." />
            }
        </section>
    `,
    styles: `
        :host {
            display: block;
            max-inline-size: 40rem;
            margin-inline: auto;
            padding: clamp(0.75rem, 3vw, 1.5rem);
            border: 1px solid var(--tumaet-ui-border-color);
            border-radius: var(--tumaet-ui-radius-xl);
            color: var(--tumaet-ui-text-color);
            background: var(--tumaet-ui-content-background);
            font: var(--tumaet-ui-font-size-base) / var(--tumaet-ui-line-height-base) var(--tumaet-ui-font-family);
        }
        section {
            display: grid;
            gap: calc(var(--tumaet-ui-spacing) * 3);
        }
        header,
        li {
            display: flex;
            flex-wrap: wrap;
            justify-content: space-between;
            align-items: center;
            gap: calc(var(--tumaet-ui-spacing) * 2);
        }
        h2 {
            margin: 0;
            font-size: var(--tumaet-ui-font-size-xl);
        }
        span {
            display: block;
            font-size: var(--tumaet-ui-font-size-sm);
        }
        ul {
            list-style: none;
            margin: 0;
            padding: 0;
        }
        li {
            padding-block: calc(var(--tumaet-ui-spacing) * 3);
        }
        li:last-child {
            padding-block-end: 0;
        }
        li + li {
            border-block-start: 1px solid var(--tumaet-ui-border-color);
        }
        li > div {
            min-inline-size: 0;
            overflow-wrap: anywhere;
        }
    `,
})
class ExerciseSearchExample {
    readonly term = signal('');
    readonly total = exercises.length;
    readonly matches = computed(() => {
        const query = this.term().trim().toLowerCase();
        return exercises.filter(({ title }) => title.toLowerCase().includes(query));
    });
}

const meta = preview.meta({
    tags: ['!manifest'],
    id: 'patterns-find-an-exercise',
    title: 'Guides/Find an exercise',
    component: ExerciseSearchExample,
    parameters: { layout: 'padded', docs: { story: { autoplay: false } } },
});

/** Search, reach an empty result, then clear the field from the keyboard. */
export const Search = meta.story({
    play: async ({ canvas, userEvent }) => {
        const field = canvas.getByRole('searchbox', { name: 'Search exercises' });
        await userEvent.type(field, 'graph');
        await waitFor(() => expect(canvas.getAllByRole('listitem')).toHaveLength(1));
        await expect(canvas.getByText('Graph traversal')).toBeVisible();
        await expect(canvas.getByRole('status')).toHaveTextContent('1 of 3 exercises');
        await userEvent.keyboard('s');
        await expect(await canvas.findByRole('heading', { name: 'No matching exercises' })).toBeVisible();
        await expect(canvas.queryByRole('list')).not.toBeInTheDocument();
        await userEvent.tab();
        await expect(canvas.getByRole('button', { name: 'Clear search' })).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await waitFor(() => expect(field).toHaveFocus());
        await waitFor(() => expect(canvas.queryByRole('button', { name: 'Clear search' })).not.toBeInTheDocument());
        await expect(field).toHaveValue('');
        await expect(canvas.getAllByRole('listitem')).toHaveLength(3);
        await expect(canvas.getByRole('status')).toHaveTextContent('3 of 3 exercises');
    },
});
