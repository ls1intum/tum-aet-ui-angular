import { argsToTemplate } from '@storybook/angular-vite';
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
});

Default.test('emits one action for keyboard activation', { tags: ['!dev', '!manifest'] }, async ({ args, canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Continue' });
    await userEvent.tab();
    await expect(button).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect(args.clicked).toHaveBeenCalledOnce();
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

const downloadIcon = `
    <svg tumAetUiIcon aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5" />
    </svg>
`;

/** Mark the download icon with `tumAetUiIcon`. While the request runs, a spinner takes its place and the label stays visible. */
export const Loading = meta.story({
    args: {
        loading: true,
        label: 'Download results',
    },
    render: ({ label, ...args }) => ({
        props: { ...args, label },
        template: `<tumaet-ui-button ${argsToTemplate(args)}>${downloadIcon} {{ label }}</tumaet-ui-button>`,
    }),
});

Loading.test('announces the busy state and prevents repeat submissions', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Download results' });
    await expect(button.querySelector('svg[aria-hidden="true"]')).not.toBeVisible();
    await expect(button.querySelector('tumaet-ui-icon')).toBeVisible();
    await expect(canvas.getByText('Download results')).toBeVisible();
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
});

/** Give an icon-only button an `ariaLabel` that names the action, such as “Download results”. */
export const IconOnly = meta.story({
    parameters: { controls: { exclude: ['label'] } },
    render: ({ label, ...args }) => ({
        props: args,
        template: `<tumaet-ui-button ${argsToTemplate(args)}>${downloadIcon}</tumaet-ui-button>`,
    }),
    args: {
        ariaLabel: 'Download results',
        label: '',
        rounded: true,
    },
});

IconOnly.test('names the action without visible text', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'Download results' })).toBeVisible();
});

/** Compare each `severity` across the solid, outlined and text variants. Switch themes to see how the colors adapt. */
export const Palette = meta.story({
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { severities, variants },
        template: `
            <div class="tumaet-ui-story-palette">
                @for (variant of variants; track variant) {
                    <strong>{{ variant }}</strong>
                }
                @for (severity of severities; track severity) {
                    @for (variant of variants; track variant) {
                        <tumaet-ui-button [severity]="severity" [variant]="variant" size="small" [ariaLabel]="severity + ' ' + variant">{{ severity }}</tumaet-ui-button>
                    }
                }
            </div>
        `,
    }),
});

/** Text and icon actions in the same toolbar must share a height. */
export const ToolbarSizing = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    render: () => ({
        props: { sizes: ['small', 'default', 'large'] },
        template: `
            @for (size of sizes; track size) {
                <tumaet-ui-button [size]="size">Export {{ size }}</tumaet-ui-button>
                <tumaet-ui-button [size]="size" [ariaLabel]="'Download ' + size">${downloadIcon}</tumaet-ui-button>
                <tumaet-ui-button [size]="size" [ariaLabel]="'Saving ' + size" loading>${downloadIcon}</tumaet-ui-button>
            }
        `,
    }),
    play: async ({ canvas }) => {
        for (const size of ['small', 'default', 'large']) {
            const text = canvas.getByRole('button', { name: 'Export ' + size });
            const icon = canvas.getByRole('button', { name: 'Download ' + size });
            const loading = canvas.getByRole('button', { name: 'Saving ' + size });
            await expect(icon.offsetHeight).toBe(text.offsetHeight);
            await expect(loading.offsetHeight).toBe(icon.offsetHeight);
            await expect(loading.offsetWidth).toBe(icon.offsetWidth);
        }
    },
});
