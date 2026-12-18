import { moduleMetadata } from '@storybook/angular-vite';

import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';
import { TumAetUiIconFieldComponent, TumAetUiIconFieldPosition } from './tumaet-ui-icon-field.component';

interface IconFieldStoryArgs {
    label: string;
    placeholder: string;
    iconPosition: TumAetUiIconFieldPosition;
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Icon Field',
    component: TumAetUiIconFieldComponent,
    subcomponents: {
        Input: TumAetUiInputDirective,
    },
    args: {
        label: 'Search courses',
        placeholder: 'Course name or identifier',
        iconPosition: 'left',
    },
    argTypes: {
        iconPosition: { control: 'inline-radio', options: ['left', 'right'] },
    },
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [TumAetUiInputDirective],
        }),
    ],
    render: (args: IconFieldStoryArgs) => ({
        props: {
            fieldId: storyId('course-search'),
            label: args.label,
            placeholder: args.placeholder,
            iconPosition: args.iconPosition,
        },
        template: `
            <label [for]="fieldId">{{ label }}</label>
            <tumaet-ui-icon-field [iconPosition]="iconPosition">
                <svg tumAetUiIcon width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="10" cy="10" r="7" />
                    <path d="m15 15 6 6" />
                </svg>
                <input [tumAetUiInputId]="fieldId" tumAetUiInput type="search" [placeholder]="placeholder" />
            </tumaet-ui-icon-field>
        `,
    }),
});

/** The magnifier gives a visual cue. Keep a visible label for the search input. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiIconFieldComponent } from '@tumaet/ui-angular/icon-field';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';

@Component({
    selector: 'app-example',
    imports: [TumAetUiIconFieldComponent, TumAetUiInputDirective],
    template: \`
        <label for="course-search">Search courses</label>
        <tumaet-ui-icon-field>
            <svg tumAetUiIcon width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
            </svg>
            <input id="course-search" tumAetUiInput type="search" placeholder="Course name or identifier" />
        </tumaet-ui-icon-field>
    \`,
})
export class ExampleComponent {}`,
            },
        },
    },
});

Default.test('reserves space before the input text', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const style = getComputedStyle(canvas.getByRole('searchbox', { name: 'Search courses' }));
    await expect(parseFloat(style.paddingInlineStart)).toBeGreaterThan(parseFloat(style.paddingInlineEnd));
});

/** Set `iconPosition="right"` to place the magnifier at the end of the field. In a right-to-left layout it appears on the left. */
export const Trailing = meta.story({
    args: {
        iconPosition: 'right',
    },
});

Trailing.test('focuses the input and reserves space for the trailing icon', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByText('Search courses'));
    const input = canvas.getByRole('searchbox', { name: 'Search courses' });
    await expect(input).toHaveFocus();
    const style = getComputedStyle(input);
    await expect(parseFloat(style.paddingInlineEnd)).toBeGreaterThan(parseFloat(style.paddingInlineStart));
});
