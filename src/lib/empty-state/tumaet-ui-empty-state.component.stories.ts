import { expect } from 'storybook/test';
import { faFileImport, faList, faMagnifyingGlass, faPlus } from '@fortawesome/free-solid-svg-icons';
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
        icon: { control: false },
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
    render: (args) => ({
        props: {
            ...args,
            icon: faList,
        },
        template: `<tumaet-ui-empty-state [icon]="icon" [title]="title" [description]="description" [variant]="variant" />`,
    }),
    parameters: { docs: { source: { code: '' } } },
});

/** Explain what will appear here and how to get started. Bind the heading with `[title]` to avoid a native browser tooltip. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { faList } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiEmptyStateComponent } from '@tumaet/ui-angular/empty-state';

@Component({
    selector: 'app-example',
    imports: [TumAetUiEmptyStateComponent],
    template:
        '<tumaet-ui-empty-state [icon]="listIcon" [title]="heading"' +
        ' description="Exercises you create for this course will be listed here. You can also import exercises from an existing course." />',
})
export class ExampleComponent {
    readonly heading = 'No exercises yet';
    readonly listIcon = faList;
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
    render: (args) => ({
        props: {
            ...args,
            icon: faMagnifyingGlass,
        },
        template: `<tumaet-ui-empty-state [icon]="icon" [title]="title" [description]="description" [variant]="variant" />`,
    }),
});

const renderWithProjectedContent = (args: Partial<EmptyStateStoryArgs>, content: string) => ({
    props: {
        ...args,
        icon: faList,
        addIcon: faPlus,
        importIcon: faFileImport,
    },
    template: `
        <tumaet-ui-empty-state [icon]="icon" [title]="title" [description]="description" [variant]="variant">
            ${content}
        </tumaet-ui-empty-state>
    `,
});

const actionsContent = `
    <ng-template tumAetUiEmptyStateActions>
        <tumaet-ui-button [icon]="addIcon">Add exercise</tumaet-ui-button>
    </ng-template>
    <ng-template tumAetUiEmptyStateActions>
        <tumaet-ui-button [icon]="importIcon" variant="outlined">Import from course</tumaet-ui-button>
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
    render: (args) => renderWithProjectedContent(args, actionsContent),
});

/** Place a help link in an `ng-template` with `tumAetUiEmptyStateDocumentation` when readers may need guidance before getting started. */
export const WithDocumentation = meta.story({
    render: (args) => renderWithProjectedContent(args, documentationContent),
});

/** The help link appears below both actions, keeping the options to create or import an exercise together. */
export const WithActionsAndDocumentation = meta.story({
    name: 'With Actions & Documentation',
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('button', { name: 'Add exercise' })).toBeVisible();
        await expect(canvas.getByRole('link', { name: 'Learn about exercises' })).toHaveAttribute('href', 'https://docs.artemis.tum.de/instructor/exercises/intro');
    },
    render: (args) => renderWithProjectedContent(args, actionsContent + documentationContent),
});
