import { argsToTemplate } from '@storybook/angular-vite';
import { expect, fn } from 'storybook/test';

import preview from '../../../.storybook/preview';
import { inlineControlStoryDecorator, storyId } from '../../../.storybook/story-decorators';
import { TumAetUiCheckboxChangeEvent, TumAetUiCheckboxComponent } from './tumaet-ui-checkbox.component';

interface CheckboxStoryArgs {
    label: string;
    inputId?: string;
    checked: boolean;
    indeterminate: boolean;
    disabled: boolean;
    changed: (event: TumAetUiCheckboxChangeEvent) => void;
    checkedChange: (checked: boolean) => void;
}

const meta = preview.meta({
    parameters: { docs: { source: { code: '' } } },
    title: 'Forms/Checkbox',
    component: TumAetUiCheckboxComponent,
    args: {
        label: 'Accept the terms and conditions',
        checked: false,
        indeterminate: false,
        disabled: false,
        changed: fn(),
        checkedChange: fn(),
    },
    argTypes: {
        inputId: { control: false },
        changed: { control: false },
        checkedChange: { control: false },
    },
    decorators: [inlineControlStoryDecorator],
    render: (args: CheckboxStoryArgs) => {
        return {
            props: { ...args, fieldId: storyId('terms') },
            template: `
                <label [for]="fieldId">
                    <tumaet-ui-checkbox
                        [inputId]="fieldId"
                        [checked]="checked"
                        ${argsToTemplate(args, { exclude: ['checked', 'label', 'changed', 'inputId'] })}
                        (changed)="checked = $event.checked; changed($event)"
                    />
                    {{ label }}
                </label>
            `,
        };
    },
});

/** Bind `[(checked)]` to the consent value. Use `changed` when you also need the original event from a user action. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TumAetUiCheckboxComponent } from '@tumaet/ui-angular/checkbox';

@Component({
    selector: 'app-example',
    standalone: true,
    imports: [TumAetUiCheckboxComponent],
    changeDetection: ChangeDetectionStrategy.OnPush,
    template:
        '<label for="terms"><tumaet-ui-checkbox inputId="terms" [(checked)]="accepted" /> ' +
        'Accept the terms and conditions</label>',
})
export class ExampleComponent {
    readonly accepted = signal(false);
}`,
            },
        },
    },
});

export const KeyboardToggle = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ args, canvas, userEvent }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Accept the terms and conditions' });
        await userEvent.tab();
        await expect(checkbox).toHaveFocus();
        await userEvent.keyboard(' ');
        await expect(checkbox).toBeChecked();
        await expect(args.checkedChange).toHaveBeenCalledWith(true);
        await expect(args.changed).toHaveBeenCalledWith(expect.objectContaining({ checked: true }));
    },
});

/** Bind `checked` to restore previously recorded consent without emitting `changed`. */
export const Checked = meta.story({
    args: {
        checked: true,
    },
});

/** Select one submission to see the mixed state. The group checkbox selects or clears both rows. */
export const PartialSelection = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { ada: true, grace: false },
        template: `
            <fieldset class="tumaet-ui-story-form">
                <legend>Submissions</legend>
                <label>
                    <tumaet-ui-checkbox
                        [checked]="ada && grace"
                        [indeterminate]="ada !== grace"
                        (checkedChange)="ada = $event; grace = $event"
                    />
                    Select all submissions
                </label>
                <label><tumaet-ui-checkbox [(checked)]="ada" /> Ada Lovelace</label>
                <label><tumaet-ui-checkbox [(checked)]="grace" /> Grace Hopper</label>
            </fieldset>
        `,
    }),
});

export const SelectsAll = PartialSelection.extend({
    tags: ['!dev', '!autodocs', '!manifest'],
    play: async ({ canvas, userEvent }) => {
        const all = canvas.getByRole('checkbox', { name: 'Select all submissions' });
        const ada = canvas.getByRole('checkbox', { name: 'Ada Lovelace' });
        const grace = canvas.getByRole('checkbox', { name: 'Grace Hopper' });
        await expect(all).toBePartiallyChecked();
        await userEvent.click(all);
        await expect(grace).toBeChecked();
        await expect(all).toBeChecked();
        await userEvent.keyboard(' ');
        await expect(ada).not.toBeChecked();
        await expect(grace).not.toBeChecked();
        await userEvent.click(ada);
        await expect(all).toBePartiallyChecked();
    },
});

/** A disabled checkbox still shows the recorded choice. Clicking its label cannot change it. */
export const Disabled = meta.story({
    args: {
        checked: true,
        disabled: true,
    },
    play: async ({ args, canvas, userEvent }) => {
        const checkbox = canvas.getByRole('checkbox', { name: 'Accept the terms and conditions' });
        await expect(checkbox).toBeDisabled();
        await userEvent.click(canvas.getByText('Accept the terms and conditions'));
        await expect(checkbox).toBeChecked();
        await expect(args.changed).not.toHaveBeenCalled();
    },
});

/**
 * A checkbox stays square beside a label that wraps onto several lines.
 * <p>
 * Two things used to break this, and both showed only once the label needed more than one line, because that is when
 * the row is taller than the control. The size is derived from `--tumaet-ui-spacing`, and in a context that does not
 * carry that token the calc() was invalid: the width collapsed and the height fell back to auto, so a flex row's
 * default `stretch` grew the control to the full height of the label. Separately, the visible box sized itself as 100%
 * of the host and added a border on top, so without a global border-box reset it came out two pixels taller than wide.
 * <p>
 * The box is measured rather than the host, because the box is what a reader actually sees.
 */
export const StaysSquareBesideAWrappingLabel = meta.story({
    tags: ['!dev', '!autodocs'],
    render: (args) => ({
        props: { ...args, fixtureId: storyId('checkbox') },
        template: `
            <div style="width: 420px;">
                <div style="display: flex; align-items: center; gap: 8px;">
                    <tumaet-ui-checkbox [inputId]="fixtureId + '-wrap-centered'" [name]="fixtureId + '-wrap-centered'" data-testid="wrap-centered" />
                    <label [for]="fixtureId + '-wrap-centered'">Alle Passkeys löschen. Du musst deine Geräte erneut registrieren, bevor du dich das nächste Mal mit einem Passkey anmeldest.</label>
                </div>
                <div style="display: flex; gap: 8px;">
                    <tumaet-ui-checkbox [inputId]="fixtureId + '-wrap-stretched'" [name]="fixtureId + '-wrap-stretched'" data-testid="wrap-stretched" />
                    <label [for]="fixtureId + '-wrap-stretched'">Alle Passkeys löschen. Du musst deine Geräte erneut registrieren, bevor du dich das nächste Mal mit einem Passkey anmeldest.</label>
                </div>
                <div style="--tumaet-ui-spacing: initial; display: flex; gap: 8px;">
                    <tumaet-ui-checkbox [inputId]="fixtureId + '-wrap-untokened'" [name]="fixtureId + '-wrap-untokened'" data-testid="wrap-untokened" />
                    <label [for]="fixtureId + '-wrap-untokened'">Alle Passkeys löschen. Du musst deine Geräte erneut registrieren, bevor du dich das nächste Mal mit einem Passkey anmeldest.</label>
                </div>
            </div>
        `,
    }),
    play: async ({ canvas }) => {
        for (const id of ['wrap-centered', 'wrap-stretched', 'wrap-untokened']) {
            const box = canvas.getByTestId(id).querySelector('.tumaet-ui-checkbox-box')!.getBoundingClientRect();

            await expect(box.width, `${id} width`).toBeGreaterThan(0);
            await expect(box.width, `${id} is square`).toBeCloseTo(box.height, 1);
        }
    },
});

export const StaysSquareInATightRow = meta.story({
    tags: ['!dev', '!autodocs'],
    render: (args) => ({
        props: { ...args, fixtureId: storyId('checkbox') },
        template: `
            <div style="display: flex; align-items: center; gap: 8px; width: 120px;">
                <tumaet-ui-checkbox [inputId]="fixtureId + '-tight'" [name]="fixtureId + '-tight'" data-testid="tight-checkbox" />
                <label [for]="fixtureId + '-tight'">A label far too long to fit beside the box in this row</label>
            </div>
        `,
    }),
    play: async ({ canvas }) => {
        const checkbox = canvas.getByTestId('tight-checkbox');
        const { width, height } = checkbox.getBoundingClientRect();

        await expect(width).toBeGreaterThan(0);
        await expect(width).toBeCloseTo(height, 1);
    },
});
