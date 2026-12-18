import { moduleMetadata } from '@storybook/angular-vite';

import { expect } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { formStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiInputDirective } from '../input/tumaet-ui-input.directive';
import { TumAetUiInputGroupAddonComponent } from './tumaet-ui-input-group-addon.component';
import { TumAetUiInputGroupComponent } from './tumaet-ui-input-group.component';

interface InputGroupStoryArgs {
    label: string;
    placeholder: string;
    prefix: string;
    suffix: string;
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Input Group',
    component: TumAetUiInputGroupComponent,
    subcomponents: {
        Addon: TumAetUiInputGroupAddonComponent,
        Input: TumAetUiInputDirective,
    },
    args: {
        label: 'Budget',
        placeholder: '0',
        prefix: '€',
        suffix: 'EUR',
    },
    decorators: [
        formStoryDecorator,
        moduleMetadata({
            imports: [TumAetUiInputDirective, TumAetUiInputGroupAddonComponent],
        }),
    ],
    render: (args: InputGroupStoryArgs) => ({
        props: { ...args, fieldId: storyId('budget') },
        template: `
            <label [for]="fieldId">{{ label }}</label>
            <tumaet-ui-input-group>
                <tumaet-ui-input-group-addon>{{ prefix }}</tumaet-ui-input-group-addon>
                <input [tumAetUiInputId]="fieldId" [tumAetUiInputDescribedBy]="fieldId + '-currency'" tumAetUiInput inputmode="decimal" [placeholder]="placeholder" />
                <tumaet-ui-input-group-addon [id]="fieldId + '-currency'">{{ suffix }}</tumaet-ui-input-group-addon>
            </tumaet-ui-input-group>
        `,
    }),
});

/** Keep the currency outside the editable amount. Reference the EUR suffix with `aria-describedby` so screen readers announce the unit. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TumAetUiInputGroupComponent, TumAetUiInputGroupAddonComponent } from '@tumaet/ui-angular/input-group';
import { TumAetUiInputDirective } from '@tumaet/ui-angular/input';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiInputGroupComponent, TumAetUiInputGroupAddonComponent, TumAetUiInputDirective],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<label for="budget">Budget</label>' +
        '<tumaet-ui-input-group>' +
        '<tumaet-ui-input-group-addon>€</tumaet-ui-input-group-addon>' +
        '<input id="budget" tumAetUiInput inputmode="decimal" placeholder="0" aria-describedby="currency" />' +
        '<tumaet-ui-input-group-addon id="currency">EUR</tumaet-ui-input-group-addon>' +
        '</tumaet-ui-input-group>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

Default.test('describes the amount with its currency', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const amount = canvas.getByRole('textbox', { name: 'Budget' });
    await expect(amount).toHaveAccessibleDescription('EUR');
});
