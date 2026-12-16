import { argsToTemplate } from '@storybook/angular-vite';
import { faDownload } from '@fortawesome/free-solid-svg-icons';
import { expect, fn } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonComponent } from './tumaet-ui-button.component';
import type { TumAetUiButtonSeverity, TumAetUiButtonVariant } from './tumaet-ui-button.variants';

const severities: TumAetUiButtonSeverity[] = ['primary', 'secondary', 'success', 'info', 'warn', 'danger', 'contrast'];
const variants: TumAetUiButtonVariant[] = ['solid', 'outlined', 'text'];

const meta = preview.type<{ args: { label: string } }>().meta({
    id: 'actions-button',
    title: 'Actions/Button',
    component: TumAetUiButtonComponent,
    args: {
        clicked: fn(),
        label: 'Continue',
        severity: 'primary',
        size: 'default',
        variant: 'solid',
        disabled: false,
        rounded: false,
        loading: false,
        ariaLabel: undefined,
    },
    argTypes: {
        label: { control: 'text', description: 'Text placed between the button tags.' },
        ariaLabel: { control: 'text' },
        severity: {
            control: 'select',
            options: severities,
        },
        size: {
            control: 'select',
            options: ['small', 'default', 'large'],
        },
        variant: {
            control: 'select',
            options: variants,
        },
        icon: {
            control: false,
        },
        clicked: {
            control: false,
        },
    },
    render: ({ label, ...args }) => ({
        props: { ...args, label },
        template: `
            <tumaet-ui-button ${argsToTemplate(args)}>
                {{ label }}
            </tumaet-ui-button>
        `,
    }),
    parameters: {
        docs: { source: { code: '' } },
        layout: 'centered',
        controls: { include: ['label', 'severity', 'size', 'variant', 'disabled', 'rounded', 'loading', 'ariaLabel'] },
    },
});

/** Use a solid button for the main action. Handle `clicked` to advance a step, or set `type="submit"` to submit a form. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiButtonComponent } from '@tumaet/ui-angular/button';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonComponent],
    template:
        '<tumaet-ui-button (clicked)="goToNextStep()">Continue</tumaet-ui-button>' +
        '<p role="status">{{ status() }}</p>',
})
export class ExampleComponent {
    readonly status = signal('');

    goToNextStep(): void {
        this.status.set('Ready for the next step');
    }
}`,
            },
        },
    },
    play: async ({ args, canvas, userEvent }) => {
        const button = canvas.getByRole('button', { name: 'Continue' });
        await userEvent.tab();
        await expect(button).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        await expect(args.clicked).toHaveBeenCalledOnce();
    },
});

/** An outline keeps a secondary action visible beside a solid primary button. */
export const Outlined = meta.story({
    args: {
        variant: 'outlined',
    },
});

/** Use `variant="text"` for a less prominent action, such as cancelling an edit. */
export const Text = meta.story({
    args: {
        variant: 'text',
    },
});

/** Disable Continue while a required step is incomplete. The button skips keyboard focus and emits no `clicked` event. */
export const Disabled = meta.story({
    args: {
        disabled: true,
    },
});

/** While a request is pending, `loading` shows a spinner, marks the button busy and prevents repeat clicks. */
export const Loading = meta.story({
    args: {
        loading: true,
    },
    play: async ({ canvas }) => {
        const button = canvas.getByRole('button', { name: 'Continue' });
        await expect(button).toBeDisabled();
        await expect(button).toHaveAttribute('aria-busy', 'true');
    },
});

/** Give an icon-only button an `ariaLabel` that names the action, such as “Download results”. */
export const IconOnly = meta.story({
    parameters: { controls: { exclude: ['label'] } },
    render: ({ label, ...args }) => ({
        props: { ...args, icon: faDownload },
        template: `<tumaet-ui-button ${argsToTemplate(args)} [icon]="icon" />`,
    }),
    args: {
        ariaLabel: 'Download results',
        label: '',
        rounded: true,
    },
    play: async ({ canvas }) => {
        await expect(canvas.getByRole('button', { name: 'Download results' })).toBeVisible();
    },
});

/** Compare each `severity` across the solid, outlined and text variants. Switch themes to see how the colors adapt. */
export const Palette = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { severities, variants },
        template: `
            <div style="display: flex; flex-direction: column; gap: 1rem">
                @for (variant of variants; track variant) {
                    <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
                        @for (severity of severities; track severity) {
                            <tumaet-ui-button [severity]="severity" [variant]="variant" size="small">{{ severity }} {{ variant }}</tumaet-ui-button>
                        }
                    </div>
                }
            </div>
        `,
    }),
});
