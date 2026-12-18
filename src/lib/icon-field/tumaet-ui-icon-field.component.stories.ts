import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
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
        icon: { control: false },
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
            icon: faMagnifyingGlass,
            iconPosition: args.iconPosition,
        },
        template: `
            <label [for]="fieldId">{{ label }}</label>
            <tumaet-ui-icon-field [icon]="icon" [iconPosition]="iconPosition">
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
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { faMagnifyingGlass } from '@fortawesome/free-solid-svg-icons';
import { TumAetUiIconFieldComponent } from '@tumaet/ui-angular/icon-field';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiIconFieldComponent, TumAetUiInputDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<label>Search courses <tumaet-ui-icon-field [icon]="searchIcon">' +
        '<input tumAetUiInput type="search" placeholder="Course name or identifier" />' +
        '</tumaet-ui-icon-field>' +
        '</label>',
})
export class ExampleComponent {
    readonly searchIcon = faMagnifyingGlass;
}`,
            },
        },
    },
});

/** Set `iconPosition="right"` to place the magnifier at the end of the field. In a right-to-left layout it appears on the left. */
export const Trailing = meta.story({
    args: {
        iconPosition: 'right',
    },
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByText('Search courses'));
        await expect(canvas.getByRole('searchbox', { name: 'Search courses' })).toHaveFocus();
    },
});
