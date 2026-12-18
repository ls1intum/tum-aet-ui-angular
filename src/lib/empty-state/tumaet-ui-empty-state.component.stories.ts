import { expect } from 'storybook/test';
import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';

import { TumAetUiButtonComponent } from '../button/tumaet-ui-button.component';
import { TumAetUiEmptyStateComponent } from './tumaet-ui-empty-state.component';
import { TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateDocumentationDirective } from './tumaet-ui-empty-state-slot.directive';
import type { TumAetUiEmptyStateVariant } from './tumaet-ui-empty-state.variants';

const variants: TumAetUiEmptyStateVariant[] = ['outlined', 'solid', 'plain'];

interface EmptyStateStoryArgs {
    title: string;
    description: string;
    variant: TumAetUiEmptyStateVariant;
}

const meta = preview.meta({
    title: 'Data Display/Empty State',
    component: TumAetUiEmptyStateComponent,
    subcomponents: { EmptyStateActions: TumAetUiEmptyStateActionsDirective, EmptyStateDocumentation: TumAetUiEmptyStateDocumentationDirective },
    args: {
        title: 'No exercises yet',
        description: 'Exercises you create for this course will be listed here. You can also import exercises from an existing course.',
        variant: 'outlined',
    },
    argTypes: {
        variant: {
            control: 'select',
            options: variants,
        },
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonComponent, TumAetUiEmptyStateActionsDirective, TumAetUiEmptyStateDocumentationDirective],
        }),
    ],
    render: (args) => renderEmptyState(args, listIcon),
    parameters: { docs: { source: { code: '' } } },
});

/** Explain what will appear here and how to get started. Bind the heading with `[title]` to avoid a native browser tooltip. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiEmptyStateComponent } from '@tumaet/ui-angular/empty-state';

@Component({
    selector: 'app-example',
    imports: [TumAetUiEmptyStateComponent],
    template: \`
        <tumaet-ui-empty-state
            [title]="heading"
            description="Exercises you create for this course will be listed here. You can also import exercises from an existing course."
        >
            <svg tumAetUiIcon width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 6h2m3 0h13M3 12h2m3 0h13M3 18h2m3 0h13" />
            </svg>
        </tumaet-ui-empty-state>
    \`,
})
export class ExampleComponent {
    readonly heading = 'No exercises yet';
}`,
            },
        },
    },
});

/** Use `solid` to give the icon a filled background in the theme’s primary color. */
export const Solid = meta.story({
    args: {
        variant: 'solid',
    },
});

/** Use `plain` to remove the icon’s border and background when the surrounding view already provides a frame. */
export const Plain = meta.story({
    args: {
        variant: 'plain',
    },
});

/** When a search returns no matches, suggest a broader query or fewer filters. */
export const EmptySearchResults = meta.story({
    args: {
        title: 'No matching exercises',
        description: 'Try adjusting your search or filters to find what you are looking for.',
    },
    render: (args) => renderEmptyState(args, searchIcon),
});

const listIcon = `
    <svg tumAetUiIcon width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M3 6h2m3 0h13M3 12h2m3 0h13M3 18h2m3 0h13" />
    </svg>
`;

const searchIcon = `
    <svg tumAetUiIcon width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="10" cy="10" r="7" />
        <path d="m15 15 6 6" />
    </svg>
`;

function renderEmptyState(args: Partial<EmptyStateStoryArgs>, content: string) {
    return {
        props: args,
        template: `
            <tumaet-ui-empty-state [title]="title" [description]="description" [variant]="variant">
                ${content}
            </tumaet-ui-empty-state>
        `,
    };
}

const actionsContent = `
    <ng-template tumAetUiEmptyStateActions>
        <tumaet-ui-button>
            <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 12h16M12 4v16" />
            </svg>
            Add exercise
        </tumaet-ui-button>
    </ng-template>
    <ng-template tumAetUiEmptyStateActions>
        <tumaet-ui-button variant="outlined">
            <svg aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M3 12h12m-5-5 5 5-5 5M8 3h12v18H8" />
            </svg>
            Import from course
        </tumaet-ui-button>
    </ng-template>
`;

const documentationContent = `
    <ng-template tumAetUiEmptyStateDocumentation>
        <a href="https://docs.artemis.tum.de/instructor/exercises/intro" target="_blank" rel="noopener noreferrer">
            Learn about exercises
        </a>
    </ng-template>
`;

/** Give each button its own `ng-template` with `tumAetUiEmptyStateActions` so the buttons can wrap onto separate lines. */
export const WithActions = meta.story({
    render: (args) => renderEmptyState(args, listIcon + actionsContent),
});

/** Place a help link in an `ng-template` with `tumAetUiEmptyStateDocumentation` when readers may need guidance before getting started. */
export const WithDocumentation = meta.story({
    render: (args) => renderEmptyState(args, listIcon + documentationContent),
});

/** The help link appears below both actions, keeping the options to create or import an exercise together. */
export const WithActionsAndDocumentation = meta.story({
    name: 'With Actions & Documentation',

    render: (args) => renderEmptyState(args, listIcon + actionsContent + documentationContent),
});

WithActionsAndDocumentation.test('exposes the action alongside documentation', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Add exercise' })).toBeVisible();
    await expect(canvas.getByRole('link', { name: 'Learn about exercises' })).toHaveAttribute('href', 'https://docs.artemis.tum.de/instructor/exercises/intro');
});
