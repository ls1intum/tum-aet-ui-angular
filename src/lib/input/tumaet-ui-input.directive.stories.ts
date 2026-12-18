import { expect } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiInputDirective } from './tumaet-ui-input.directive';
import { TumAetUiInputSize } from './tumaet-ui-input.variants';

interface InputStoryArgs {
    label: string;
    placeholder: string;
    tumAetUiInputSize: TumAetUiInputSize | undefined;
    tumAetUiInputInvalid: boolean;
    disabled: boolean;
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Input',
    component: TumAetUiInputDirective,
    args: {
        label: 'Course title',
        placeholder: 'Introduction to Computer Science',
        tumAetUiInputSize: undefined,
        tumAetUiInputInvalid: false,
        disabled: false,
    },
    argTypes: {
        tumAetUiInputId: { control: false },
        tumAetUiInputDescribedBy: { control: false },
        tumAetUiInputSize: {
            control: { type: 'inline-radio', labels: { undefined: 'Default' } },
            options: [undefined, 'small', 'large'],
        },
    },
    decorators: [formStoryDecorator],
    render: (args: InputStoryArgs) => ({
        props: { ...args, fieldId: storyId('course-title') },
        template: `
            <label [for]="fieldId">{{ label }}</label>
            <input
                [tumAetUiInputId]="fieldId"
                tumAetUiInput
                [placeholder]="placeholder"
                [tumAetUiInputSize]="tumAetUiInputSize"
                [tumAetUiInputInvalid]="tumAetUiInputInvalid"
                [disabled]="disabled"
                [tumAetUiInputDescribedBy]="tumAetUiInputInvalid ? fieldId + '-error' : undefined"
            />
            @if (tumAetUiInputInvalid) {
                <div [id]="fieldId + '-error'" class="tumaet-ui-story-error" role="alert">Enter a course title.</div>
            }
        `,
    }),
});

/** Keep the course title label visible and use the placeholder for an example title. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiInputDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<label>Course title <input tumAetUiInput placeholder="Introduction to Computer Science" />' +
        '</label>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Set `tumAetUiInputInvalid` and pass the error message ID to `tumAetUiInputDescribedBy` so screen readers announce how to correct the entry. */
export const Invalid = meta.story({
    args: {
        tumAetUiInputInvalid: true,
    },
});

Invalid.test('keeps the error description and focus outline', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    await userEvent.tab();
    const input = canvas.getByRole('textbox', { name: 'Course title' });
    await expect(input).toHaveFocus();
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(input).toHaveAccessibleDescription('Enter a course title.');
    await expect(getComputedStyle(input).outlineWidth).toBe('2px');
});

/** Use the native `disabled` attribute to prevent editing and remove the field from the tab order. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
});

Disabled.test('disables the native field', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: 'Course title' })).toBeDisabled();
});

/** Use the same `tumAetUiInput` directive on a native `<textarea>`. Set `rows` to give longer descriptions more room. */
export const Multiline = meta.story({
    args: {
        label: 'Course description',
        placeholder: 'Describe the course',
    },
    render: (args) => ({
        props: { ...args, fieldId: storyId('course-description') },
        template: `
            <label [for]="fieldId">{{ label }}</label>
            <textarea
                [tumAetUiInputId]="fieldId"
                tumAetUiInput
                rows="4"
                [placeholder]="placeholder"
                [tumAetUiInputSize]="tumAetUiInputSize"
                [tumAetUiInputInvalid]="tumAetUiInputInvalid"
                [disabled]="disabled"
                [tumAetUiInputDescribedBy]="tumAetUiInputInvalid ? fieldId + '-error' : undefined"
            ></textarea>
            @if (tumAetUiInputInvalid) {
                <div [id]="fieldId + '-error'" class="tumaet-ui-story-error" role="alert">Enter a course description.</div>
            }
        `,
    }),
});
