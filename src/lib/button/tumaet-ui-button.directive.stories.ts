import { expect } from 'storybook/test';
import { argsToTemplate } from '@storybook/angular-vite';

import preview from '../../../.storybook/preview';
import { tumAetUiButtonClasses } from './tumaet-ui-button.variants';
import { TumAetUiButtonDirective } from './tumaet-ui-button.directive';

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Actions/Button Directive',
    component: TumAetUiButtonDirective,
    args: {
        severity: 'primary',
        size: 'default',
        variant: 'solid',
        rounded: false,
    },
    argTypes: {
        severity: {
            control: 'select',
            options: ['primary', 'secondary', 'success', 'info', 'warn', 'danger', 'contrast'],
        },
        size: {
            control: 'inline-radio',
            options: ['small', 'default', 'large'],
        },
        variant: {
            control: 'inline-radio',
            options: ['solid', 'outlined', 'text'],
        },
        rounded: {
            control: 'boolean',
        },
    },
    render: (args) => ({
        props: args,
        template: `<button type="button" tumAetUiButton ${argsToTemplate(args)}>Native button</button>`,
    }),
});

/** Set `type="button"` on a native button to keep a local action from submitting the surrounding form. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective],
    template: '<button type="button" tumAetUiButton>Native button</button>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Use an anchor with `href` for navigation so users can open Course details in a new tab. */
export const Link = meta.story({
    args: {
        variant: 'text',
    },
    render: (args) => ({
        props: args,
        template: `<a href="#button-directive" tumAetUiButton ${argsToTemplate(args)}>Course details</a>`,
    }),
});

/** When an element cannot use the directive, bind the result of `tumAetUiButtonClasses()` to `[class]` to include the button styles and focus outline. */
export const NativeVariantHelper = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { classes: tumAetUiButtonClasses({ severity: 'danger', size: 'small', variant: 'solid' }) },
        template: `<button type="button" [class]="classes">Delete selection</button>`,
    }),
});

NativeVariantHelper.test('keeps the keyboard focus outline visible', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Delete selection' });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    const style = getComputedStyle(button);
    await expect(style.outlineStyle).not.toBe('none');
    await expect(parseFloat(style.outlineWidth)).toBeGreaterThanOrEqual(2);
});

/** Use `rounded` for icon-only buttons and links. Give each symbol an `aria-label` that describes its action or destination. */
export const RoundedIconOnly = meta.story({
    args: {
        severity: 'secondary',
        size: 'small',
        variant: 'text',
        rounded: true,
    },
    render: (args) => ({
        props: args,
        template: `
            <button type="button" tumAetUiButton ${argsToTemplate(args)} aria-label="Open session actions">⋮</button>
            <a href="#rounded-link" tumAetUiButton ${argsToTemplate(args)} aria-label="Open exercise">→</a>
        `,
    }),
});

RoundedIconOnly.test('keeps both icon actions keyboard accessible', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Open session actions' });
    const link = canvas.getByRole('link', { name: 'Open exercise' });
    await expect(getComputedStyle(button).borderRadius).toBe('9999px');
    await expect(getComputedStyle(link).borderRadius).toBe('9999px');
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await expect(getComputedStyle(button).outlineStyle).not.toBe('none');
    await userEvent.tab();
    await expect(link).toHaveFocus();
});
