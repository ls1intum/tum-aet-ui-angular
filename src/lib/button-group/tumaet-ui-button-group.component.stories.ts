import { moduleMetadata } from '@storybook/angular-vite';

import { expect, within } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiButtonComponent } from '../button/tumaet-ui-button.component';
import { TumAetUiButtonGroupComponent } from './tumaet-ui-button-group.component';

interface ButtonGroupStoryArgs {
    firstLabel: string;
    secondLabel: string;
    thirdLabel: string;
}

const meta = preview.type<{ args: ButtonGroupStoryArgs }>().meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Actions/Button Group',
    component: TumAetUiButtonGroupComponent,
    subcomponents: {
        Button: TumAetUiButtonComponent,
        ButtonDirective: TumAetUiButtonDirective,
    },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonComponent, TumAetUiButtonDirective],
        }),
    ],
    args: {
        firstLabel: 'Previous',
        secondLabel: 'Today',
        thirdLabel: 'Next',
    },
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-button-group aria-label="Date navigation">
                <tumaet-ui-button severity="secondary">{{ firstLabel }}</tumaet-ui-button>
                <tumaet-ui-button severity="secondary">{{ secondLabel }}</tumaet-ui-button>
                <tumaet-ui-button severity="secondary">{{ thirdLabel }}</tumaet-ui-button>
            </tumaet-ui-button-group>
        `,
    }),
});

async function checkDateNavigation(group: HTMLElement, labels: string[]): Promise<void> {
    const buttons = within(group).getAllByRole('button');
    await expect(buttons).toHaveLength(3);
    for (const [index, label] of labels.entries()) {
        await expect(buttons[index]).toHaveAccessibleName(label);
    }
    const [first, middle, last] = buttons.map((button) => getComputedStyle(button));
    await expect(first.borderStartStartRadius).not.toBe('0px');
    await expect(first.borderStartEndRadius).toBe('0px');
    await expect(first.borderEndEndRadius).toBe('0px');
    await expect(first.borderInlineEndWidth).toBe('0px');
    await expect(middle.borderRadius).toBe('0px');
    await expect(middle.borderInlineEndWidth).toBe('0px');
    await expect(last.borderStartStartRadius).toBe('0px');
    await expect(last.borderEndStartRadius).toBe('0px');
    await expect(last.borderStartEndRadius).not.toBe('0px');
    await expect(last.borderInlineEndWidth).not.toBe('0px');
}

/** Give related actions a shared `aria-label`, such as “Date navigation”. Each button still has its own name and action. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiButtonComponent } from '@tumaet/ui-angular/button';
import { TumAetUiButtonGroupComponent } from '@tumaet/ui-angular/button-group';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonGroupComponent, TumAetUiButtonComponent],
    template:
        '<tumaet-ui-button-group aria-label="Date navigation">' +
        '  <tumaet-ui-button severity="secondary">Previous</tumaet-ui-button>' +
        '  <tumaet-ui-button severity="secondary">Today</tumaet-ui-button>' +
        '  <tumaet-ui-button severity="secondary">Next</tumaet-ui-button>' +
        '</tumaet-ui-button-group>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

Default.test('keeps date actions in order', { tags: ['!dev', '!manifest'] }, async ({ canvas, args }) => {
    await checkDateNavigation(canvas.getByRole('group', { name: 'Date navigation' }), [args.firstLabel, args.secondLabel, args.thirdLabel]);
});

/** Use `<button tumAetUiButton>` for every direct child when the actions need native button attributes. */
export const NativeButtons = meta.story({
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-button-group aria-label="Date navigation">
                <button tumAetUiButton severity="secondary">{{ firstLabel }}</button>
                <button tumAetUiButton severity="secondary">{{ secondLabel }}</button>
                <button tumAetUiButton severity="secondary">{{ thirdLabel }}</button>
            </tumaet-ui-button-group>
        `,
    }),
});

NativeButtons.test('groups native date actions in order', { tags: ['!dev', '!manifest'] }, async ({ canvas, args }) => {
    await checkDateNavigation(canvas.getByRole('group', { name: 'Date navigation' }), [args.firstLabel, args.secondLabel, args.thirdLabel]);
});

/** With `dir="rtl"`, Previous appears on the right and Next on the left. The rounded corners follow the outer edges automatically. */
export const NativeButtonsRtl = meta.story({
    name: 'Native buttons in right-to-left layouts',
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-button-group dir="rtl" aria-label="Date navigation">
                <button tumAetUiButton severity="secondary">{{ firstLabel }}</button>
                <button tumAetUiButton severity="secondary">{{ secondLabel }}</button>
                <button tumAetUiButton severity="secondary">{{ thirdLabel }}</button>
            </tumaet-ui-button-group>
        `,
    }),
});

NativeButtonsRtl.test('preserves logical order in RTL', { tags: ['!dev', '!manifest'] }, async ({ canvas, args }) => {
    await checkDateNavigation(canvas.getByRole('group', { name: 'Date navigation' }), [args.firstLabel, args.secondLabel, args.thirdLabel]);
});
