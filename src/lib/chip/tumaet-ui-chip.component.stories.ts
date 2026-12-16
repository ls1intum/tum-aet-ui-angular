import preview from '../../../.storybook/preview';
import { argsToTemplate } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import { TumAetUiChipComponent } from './tumaet-ui-chip.component';

const meta = preview.meta({
    title: 'Data Display/Chip',
    component: TumAetUiChipComponent,
    args: {
        label: 'Machine Learning',
        removed: fn(),
        removable: false,
        removeAriaLabel: 'Remove Machine Learning',
    },
    argTypes: {
        removed: { control: false },
        size: { control: 'inline-radio', options: [undefined, 'small'] },
        removeAriaLabel: { if: { arg: 'removable' }, control: 'text' },
    },
    parameters: { docs: { source: { code: '' } } },
});

export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiChipComponent } from '@tumaet/ui-angular/chip';

@Component({
    selector: 'app-example',
    imports: [TumAetUiChipComponent],
    template: '<tumaet-ui-chip label="Machine Learning" />',
})
export class ExampleComponent {}`,
            },
        },
    },
});

export const Removable = meta.story({
    args: {
        removable: true,
    },
});

export const Compact = meta.story({
    args: {
        label: 'Tutorial',
        removeAriaLabel: 'Remove Tutorial',
        size: 'small',
    },
});

/** A label longer than the space its container leaves truncates with an ellipsis; the remove button stays visible. */
export const Truncated = meta.story({
    args: {
        label: 'Introduction to Machine Learning and Neural Networks',
        removable: true,
        removeAriaLabel: 'Remove Introduction to Machine Learning and Neural Networks',
    },
    render: (args) => ({
        props: args,
        template: `<div style="width: 12rem"><tumaet-ui-chip ${argsToTemplate(args)} /></div>`,
    }),
});

export const RemoveByKeyboard = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    args: { removable: true },
    play: async ({ args, canvas, userEvent }) => {
        const remove = canvas.getByRole('button', { name: 'Remove Machine Learning' });
        await userEvent.tab();
        await expect(remove).toHaveFocus();
        await userEvent.keyboard('{Delete}');
        await expect(args.removed).toHaveBeenCalledTimes(1);
    },
});
