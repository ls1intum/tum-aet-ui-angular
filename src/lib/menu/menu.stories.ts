import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button';
import { AetMenu } from './index';

/**
 * Offer course commands and links in one keyboard-navigable list. Import `AetMenu` for the
 * [SDK menu parts](https://ui-sdk.dev/docs/angular/components/menu) and use a `data-tumaet` ancestor for styling. Set the preferred side and
 * alignment on the content. The SDK can flip or shift the menu to keep it on screen.
 */
@Component({
    selector: 'tumaet-ui-menu-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [AetMenu, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: `
        <ng-container uiMenu (action)="role.set($event.value)">
            <button type="button" tumAetUiButton uiMenuTrigger>Course actions</button>
            <div *uiMenuContent="{ side: side(), align: align(), sideOffset: 4 }">
                <div uiMenuGroup>
                    <div uiMenuGroupLabel>Participants</div>
                    <div uiMenuItem value="students">Add students</div>
                    <div uiMenuItem value="tutors">Add tutors</div>
                    <div uiMenuItem value="editors" disabled>Add editors</div>
                </div>
                <div uiMenuSeparator></div>
                <a uiMenuItem href="https://docs.artemis.cit.tum.de" target="_blank" rel="noreferrer">Open documentation</a>
            </div>
        </ng-container>
        @if (role()) {
            <p role="status">Adding {{ role() }}</p>
        }
    `,
})
class MenuDemoComponent {
    /** Preferred edge of the trigger. Start and end follow the reading direction. */
    readonly side = input<'top' | 'bottom' | 'start' | 'end'>('bottom');
    /** Alignment along the chosen edge. */
    readonly align = input<'start' | 'center' | 'end'>('end');
    protected readonly role = signal('');
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Navigation/Menu',
    component: MenuDemoComponent,
    parameters: { docs: { source: { code: '' } } },
    args: { side: 'bottom', align: 'end' },
    argTypes: {
        side: { control: 'inline-radio', options: ['top', 'bottom', 'start', 'end'] },
        align: { control: 'inline-radio', options: ['start', 'center', 'end'] },
    },
});

/** Choose a participant role to start adding people. The documentation link preserves native link behavior. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { AetMenu } from '@tumaet/ui-angular/menu';

@Component({
    selector: 'app-example',
    imports: [AetMenu, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: \`
        <ng-container uiMenu (action)="role.set($event.value)">
            <button type="button" tumAetUiButton uiMenuTrigger>Course actions</button>
            <div *uiMenuContent="{ side: 'bottom', align: 'end', sideOffset: 4 }">
                <div uiMenuGroup>
                    <div uiMenuGroupLabel>Participants</div>
                    <div uiMenuItem value="students">Add students</div>
                    <div uiMenuItem value="tutors">Add tutors</div>
                    <div uiMenuItem value="editors" disabled>Add editors</div>
                </div>
                <div uiMenuSeparator></div>
                <a uiMenuItem href="https://docs.artemis.cit.tum.de" target="_blank" rel="noreferrer">Open documentation</a>
            </div>
        </ng-container>
        @if (role()) {
            <p role="status">Adding {{ role() }}</p>
        }
    \`,
})
export class ExampleComponent {
    readonly role = signal('');
}`,
            },
        },
    },
});

/** Open the menu above a footer button, aligned to its leading edge. */
export const Opened = meta.story({
    args: { side: 'top', align: 'start' },
    tags: ['!autodocs'],
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Course actions' }));
        const menu = await canvas.findByRole('menu', { name: 'Course actions' });
        await expect(within(menu).getByRole('group', { name: 'Participants' })).toBeVisible();
    },
});

/** Place a sidebar menu toward the inline end. Arrow Up skips the divider and returns to the group. */
export const SeparatorsAndGroup = meta.story({
    args: { side: 'end', align: 'center' },
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Course actions' });
        trigger.focus();
        await userEvent.keyboard('{ArrowDown}');
        const menu = await canvas.findByRole('menu', { name: 'Course actions' });
        await expect(within(menu).getByRole('separator')).toBeVisible();
        const group = within(menu).getByRole('group', { name: 'Participants' });
        await waitFor(() => expect(within(group).getByRole('menuitem', { name: 'Add students' })).toHaveFocus());
        await userEvent.keyboard('{End}');
        await expect(within(menu).getByRole('menuitem', { name: 'Open documentation' })).toHaveFocus();
        await userEvent.keyboard('{ArrowUp}');
        await expect(within(group).getByRole('menuitem', { name: 'Add editors' })).toHaveFocus();
        await userEvent.keyboard('{Escape}');
    },
});

/** Nest export formats under one command. Escape closes one level at a time. */
export const ExportSubmenu = meta.story({
    decorators: [moduleMetadata({ imports: [...AetMenu, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `
            <ng-container uiMenu>
                <button type="button" tumAetUiButton uiMenuTrigger>Results</button>
                <div *uiMenuContent>
                    <ng-container uiMenuSub>
                        <div uiMenuSubTrigger>Export <span aria-hidden="true">›</span></div>
                        <div *uiMenuSubContent="{ side: 'end', align: 'start', sideOffset: 4 }">
                            <div uiMenuItem value="csv">CSV</div>
                            <div uiMenuItem value="xlsx">Excel</div>
                        </div>
                    </ng-container>
                </div>
            </ng-container>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Results' });
        trigger.focus();
        await userEvent.keyboard('{ArrowDown}');
        const submenu = await canvas.findByRole('menuitem', { name: 'Export' });
        await waitFor(() => expect(submenu).toHaveFocus());
        await userEvent.keyboard('{ArrowRight}');
        await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'CSV' })).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(submenu).toHaveFocus());
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
    },
});

export const KeyboardNavigation = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Course actions' });
        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard('{ArrowDown}');
        await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Add students' })).toHaveFocus());
        await userEvent.keyboard('{ArrowDown}{ArrowDown}');
        const disabled = canvas.getByRole('menuitem', { name: 'Add editors' });
        await expect(disabled).toHaveFocus();
        await expect(disabled).toHaveAttribute('aria-disabled', 'true');
        await userEvent.keyboard('{Enter}');
        await expect(trigger).toHaveAttribute('aria-expanded', 'true');
        await expect(canvas.queryByRole('status')).toBeNull();
        await userEvent.keyboard('{ArrowUp}{Enter}');
        await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Adding tutors'));
        await waitFor(() => expect(trigger).toHaveFocus());
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
});

/** Click outside or press Tab to dismiss and move to the next control. */
export const Dismissal = meta.story({
    tags: ['!dev', '!autodocs'],
    decorators: [moduleMetadata({ imports: [...AetMenu, TumAetUiButtonDirective] })],
    render: () => ({
        template: `
            <ng-container uiMenu [modal]="false">
                <button type="button" tumAetUiButton uiMenuTrigger>Course actions</button>
                <div *uiMenuContent>
                    <div uiMenuItem value="students">Add students</div>
                    <div uiMenuItem value="tutors">Add tutors</div>
                </div>
            </ng-container>
            <button type="button" tumAetUiButton severity="secondary">Next control</button>
        `,
    }),
});
