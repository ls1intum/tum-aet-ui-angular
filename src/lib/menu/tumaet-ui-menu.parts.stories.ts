import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { componentWrapperDecorator, moduleMetadata } from '@storybook/angular-vite';
import { expect, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button';
import { TumAetUiMenuParts } from './index';

/**
 * Offer course commands and links in one keyboard-navigable list. Import `TumAetUiMenuParts` for the
 * [SDK menu parts](https://ui-sdk.dev/docs/angular/components/menu) and use a `data-tumaet` ancestor for styling.
 * Menus open below the trigger at its leading edge. The SDK flips or shifts them when space is tight.
 */
@Component({
    selector: 'tumaet-ui-menu-demo',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TumAetUiMenuParts, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: `
        <ng-container uiMenu [defaultOpen]="defaultOpen()" (action)="role.set($event.value)">
            <button type="button" tumAetUiButton uiMenuTrigger>Course actions</button>
            <div *uiMenuContent="{ side: side(), align: align() }">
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
    /** Start with the menu visible. */
    readonly defaultOpen = input(false);
    /** Preferred edge of the trigger. Start and end follow the reading direction. */
    readonly side = input<'top' | 'bottom' | 'start' | 'end'>('bottom');
    /** Alignment along the chosen edge. */
    readonly align = input<'start' | 'center' | 'end'>('start');
    protected readonly role = signal('');
}

const meta = preview.meta({
    tags: ['sdk-parts'],
    title: 'Navigation/Menu',
    component: MenuDemoComponent,
    parameters: { docs: { source: { code: '' } } },
    args: { side: 'bottom', align: 'start' },
    argTypes: {
        defaultOpen: { control: false },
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
import { TumAetUiMenuParts } from '@tumaet/ui-angular/menu';

@Component({
    selector: 'app-example',
    imports: [TumAetUiMenuParts, TumAetUiButtonDirective],
    host: { 'data-tumaet': '' },
    template: \`
        <ng-container uiMenu (action)="role.set($event.value)">
            <button type="button" tumAetUiButton uiMenuTrigger>Course actions</button>
            <div *uiMenuContent>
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

/** Inspect the open menu. Press Escape to dismiss it and Arrow Down to reopen it on the first command. */
export const Opened = meta.story({
    args: { defaultOpen: true },
    tags: ['!autodocs'],
});

Opened.test('opens with an accessible name', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    await waitFor(() => expect(canvas.getByRole('menu', { name: 'Course actions' })).toBeVisible());
});

Default.test('opens with Arrow Down', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    canvas.getByRole('button', { name: 'Course actions' }).focus();
    await userEvent.keyboard('{ArrowDown}');
    const menu = await canvas.findByRole('menu', { name: 'Course actions' });
    await waitFor(() => expect(within(menu).getByRole('group', { name: 'Participants' })).toBeVisible());
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Add students' })).toHaveFocus());
});

/** Arrow Down skips the separator and the Language heading to reach English. */
export const SeparatorsAndGroup = meta.story({
    decorators: [moduleMetadata({ imports: [...TumAetUiMenuParts, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `
            <ng-container uiMenu>
                <button type="button" tumAetUiButton uiMenuTrigger>Account</button>
                <div *uiMenuContent>
                    <div uiMenuItem value="settings">Settings</div>
                    <div uiMenuSeparator></div>
                    <div uiMenuGroup>
                        <div uiMenuGroupLabel>Language</div>
                        <div uiMenuItem value="en">English</div>
                        <div uiMenuItem value="de">Deutsch</div>
                    </div>
                    <div uiMenuSeparator></div>
                    <div uiMenuItem value="sign-out">Sign out</div>
                </div>
            </ng-container>
        `,
    }),
});

SeparatorsAndGroup.test('skips separators during keyboard navigation', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Account' });
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    const menu = await canvas.findByRole('menu', { name: 'Account' });
    await expect(within(menu).getAllByRole('separator')).toHaveLength(2);
    const group = within(menu).getByRole('group', { name: 'Language' });
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    await expect(within(group).getByRole('menuitem', { name: 'English' })).toHaveFocus();
});

/** Nest export formats under one command. Escape closes one level at a time. */
export const ExportSubmenu = meta.story({
    decorators: [moduleMetadata({ imports: [...TumAetUiMenuParts, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        template: `
            <ng-container uiMenu>
                <button type="button" tumAetUiButton uiMenuTrigger>Results</button>
                <div *uiMenuContent>
                    <ng-container uiMenuSub>
                        <div uiMenuSubTrigger>
                            Export
                            <svg uiMenuItemIcon mirror width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="m9 6 6 6-6 6" />
                            </svg>
                        </div>
                        <div *uiMenuSubContent>
                            <div uiMenuItem value="csv">CSV</div>
                            <div uiMenuItem value="xlsx">Excel</div>
                        </div>
                    </ng-container>
                </div>
            </ng-container>
        `,
    }),
});

ExportSubmenu.test('closes the submenu before the parent menu', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Results' });
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    const submenu = await canvas.findByRole('menuitem', { name: 'Export' });
    await waitFor(() => expect(submenu).toHaveFocus());
    await userEvent.keyboard(getComputedStyle(submenu).direction === 'rtl' ? '{ArrowLeft}' : '{ArrowRight}');
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'CSV' })).toHaveFocus());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(submenu).toHaveFocus());
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
});

/** Keep independent settings in checkbox items. Use a radio group when exactly one sort order applies. */
export const ViewOptions = meta.story({
    decorators: [moduleMetadata({ imports: [...TumAetUiMenuParts, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { showScore: signal(false), order: signal('Date') },
        template: `
            <ng-container uiMenu>
                <button type="button" tumAetUiButton uiMenuTrigger severity="secondary">View options</button>
                <div *uiMenuContent="{ align: 'start' }">
                    <div uiMenuCheckboxItem value="scores" [(checked)]="showScore">
                        <span uiMenuItemIndicator keepMounted aria-hidden="true">✓</span> Show scores
                    </div>
                    <div uiMenuSeparator></div>
                    <div uiMenuRadioGroup [(value)]="order">
                        <div uiMenuGroupLabel>Sort by</div>
                        @for (column of ['Date', 'Name']; track column) {
                            <div uiMenuRadioItem [value]="column">
                                <span uiMenuItemIndicator keepMounted aria-hidden="true">✓</span> {{ column }}
                            </div>
                        }
                    </div>
                </div>
            </ng-container>
            <p role="status">Sorted by {{ order() }} · Scores {{ showScore() ? 'visible' : 'hidden' }}</p>
        `,
    }),
});

ViewOptions.test('preserves independent choices when the menu reopens', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'View options' });
    await userEvent.click(trigger);
    await userEvent.click(await canvas.findByRole('menuitemcheckbox', { name: 'Show scores' }));
    await userEvent.click(await canvas.findByRole('menuitemradio', { name: 'Name' }));
    await waitFor(() => expect(canvas.getByRole('status')).toHaveTextContent('Sorted by Name · Scores visible'));
    await waitFor(() => expect(canvas.getByRole('menu')).toBeVisible());
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(trigger).toHaveFocus());
    await userEvent.keyboard('{Enter}');
    await expect(await canvas.findByRole('menuitemcheckbox', { name: 'Show scores' })).toBeChecked();
    await expect(canvas.getByRole('menuitemradio', { name: 'Name' })).toBeChecked();
    await expect(canvas.getByRole('menuitemradio', { name: 'Date' })).not.toBeChecked();
});

/** Define commands once as data. The SDK displays each shortcut and runs it even when the menu is closed. */
export const CommandShortcuts = meta.story({
    decorators: [moduleMetadata({ imports: [...TumAetUiMenuParts, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        props: {
            panel: signal('Instructions'),
            commands: [
                { label: 'Show instructions', value: 'Instructions', shortcut: 'alt+shift+i' },
                { label: 'Show hints', value: 'Hints', shortcut: 'alt+shift+h' },
            ],
        },
        template: `
            <ng-container uiMenu [items]="commands" (action)="panel.set($event.value)">
                <button type="button" tumAetUiButton uiMenuTrigger>Exercise help</button>
                <div *uiMenuContent><div uiMenuItems></div></div>
            </ng-container>
            <p role="status">{{ panel() }}</p>
            @if (panel() === 'Hints') {
                <p>Compare the target with the middle element. Which half can you discard?</p>
            } @else {
                <p>Find the index of a given number in a sorted array.</p>
            }
        `,
    }),
});

/** Right-click the submission or use the Actions button to open the same menu. With the keyboard, Tab to Actions and press Enter. */
export const ContextMenu = meta.story({
    decorators: [moduleMetadata({ imports: [...TumAetUiMenuParts, TumAetUiButtonDirective] })],
    parameters: { controls: { disable: true } },
    render: () => ({
        props: { detail: signal('') },
        template: `
            <ng-container uiMenu (action)="detail.set($event.value)">
                <article uiMenuContextTrigger tabindex="-1" aria-label="Submission 42" class="tumaet:flex tumaet:items-center tumaet:gap-2">
                    Submission 42
                    <button type="button" tumAetUiButton uiMenuTrigger severity="secondary">Actions</button>
                </article>
                <div *uiMenuContent aria-label="Actions">
                    <div uiMenuItem value="Submitted at 14:32">Show submission time</div>
                    <div uiMenuItem value="Edit" disabled>Edit submission</div>
                    <div uiMenuItem value="8 of 10 tests passed">Show test results</div>
                </div>
            </ng-container>
            <output aria-label="Submission details">{{ detail() }}</output>
        `,
    }),
});

ContextMenu.test('opens from the keyboard and leaves disabled commands inactive', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Actions' });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    const menu = await canvas.findByRole('menu', { name: 'Actions' });
    await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Show submission time' })).toHaveFocus());
    await userEvent.keyboard('{ArrowDown}');
    const edit = within(menu).getByRole('menuitem', { name: 'Edit submission' });
    await expect(edit).toHaveFocus();
    await expect(edit).toHaveAttribute('aria-disabled', 'true');
    await userEvent.keyboard('{Enter}');
    await expect(edit).toHaveFocus();
    const details = canvas.getByRole('status', { name: 'Submission details' });
    await expect(details).toHaveTextContent(/^$/);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(details).toHaveTextContent('8 of 10 tests passed'));
    await waitFor(() => expect(trigger).toHaveFocus());
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

ContextMenu.test('returns focus to the submission after a right-click and selection', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const submission = canvas.getByRole('article', { name: 'Submission 42' });
    await userEvent.pointer({ target: submission, keys: '[MouseRight]' });
    const menu = await canvas.findByRole('menu', { name: 'Actions' });
    await userEvent.click(within(menu).getByRole('menuitem', { name: 'Show submission time' }));
    await waitFor(() => expect(canvas.getByRole('status', { name: 'Submission details' })).toHaveTextContent('Submitted at 14:32'));
    await waitFor(() => expect(submission).toHaveFocus());
    await expect(canvas.queryByRole('menu')).toBeNull();
});

export const RightToLeft = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    decorators: [componentWrapperDecorator((story) => `<div dir="rtl">${story}</div>`)],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Course actions' });
        await userEvent.click(trigger);
        const menu = await canvas.findByRole('menu', { name: 'Course actions' });
        await waitFor(() => expect(menu).toHaveAttribute('data-align', 'start'));
        await waitFor(async () => {
            const anchor = trigger.getBoundingClientRect();
            const panel = menu.getBoundingClientRect();
            await expect(panel.top).toBeGreaterThan(anchor.bottom);
            // The SDK keeps an 8px viewport gutter when the trigger touches the right edge.
            await expect(Math.abs(panel.right - Math.min(anchor.right, window.innerWidth - 8))).toBeLessThan(1);
        });
        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(trigger).toHaveFocus());
    },
});

Default.test('navigates and activates commands from the keyboard', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button', { name: 'Course actions' });
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getByRole('menuitem', { name: 'Add students' })).toHaveFocus());
    await userEvent.keyboard('{End}');
    await expect(canvas.getByRole('menuitem', { name: 'Open documentation' })).toHaveFocus();
    await userEvent.keyboard('{ArrowUp}');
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
});

/** Click outside or press Tab to dismiss and move to the next control. */
export const Dismissal = meta.story({
    tags: ['!dev', '!autodocs', '!manifest'],
    decorators: [moduleMetadata({ imports: [...TumAetUiMenuParts, TumAetUiButtonDirective] })],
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
