import { FaIconComponent } from '@fortawesome/angular-fontawesome';
import { faClock } from '@fortawesome/free-solid-svg-icons';
import { argsToTemplate, moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';

import { TumAetUiTagComponent, TumAetUiTagSeverity } from './tumaet-ui-tag.component';

const severities: TumAetUiTagSeverity[] = ['secondary', 'success', 'info', 'warn', 'danger', 'contrast'];
const meta = preview.meta({
    title: 'Data Display/Tag',
    component: TumAetUiTagComponent,
    args: {
        value: 'Draft',
        size: 'md',
        severity: 'secondary',
        rounded: false,
    },
    argTypes: {
        size: { control: 'inline-radio', options: ['sm', 'md'] },
        severity: {
            control: 'select',
            options: severities,
        },
    },
    parameters: { docs: { source: { code: '' } } },
});

/** Use `secondary` for a neutral state such as a draft. The text should identify the state even without color. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiTagComponent } from '@tumaet/ui-angular/tag';

@Component({
    selector: 'app-example',
    imports: [TumAetUiTagComponent],
    template: '<tumaet-ui-tag value="Draft" severity="secondary" />',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Use `success` to mark content that is now available to readers. */
export const Published = meta.story({
    args: {
        severity: 'success',
        value: 'Published',
    },
});

/** Use `info` to distinguish work under review from a draft. */
export const InReview = meta.story({
    args: {
        severity: 'info',
        value: 'In review',
    },
});

/** Omit `value` to put a clock icon and the words “Due soon” inside the tag. */
export const DueSoon = meta.story({
    argTypes: { value: { control: false } },
    args: {
        severity: 'warn',
        value: undefined,
    },
    decorators: [moduleMetadata({ imports: [FaIconComponent] })],
    render: (args) => ({
        props: { ...args, faClock },
        template: `<tumaet-ui-tag ${argsToTemplate(args)}><fa-icon [icon]="faClock" />Due soon</tumaet-ui-tag>`,
    }),
});

/** Pair `danger` with an explicit label once the deadline has passed. */
export const Overdue = meta.story({
    args: {
        severity: 'danger',
        value: 'Overdue',
    },
});

/** Use `contrast` to distinguish archived items from active ones in a mixed list. */
export const Archived = meta.story({
    args: {
        severity: 'contrast',
        value: 'Archived',
    },
});
