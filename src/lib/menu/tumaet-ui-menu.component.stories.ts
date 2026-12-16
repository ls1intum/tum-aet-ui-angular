import { moduleMetadata } from '@storybook/angular-vite';
import { expect, screen, waitFor, within } from 'storybook/test';
import preview from '../../../.storybook/preview';
import { TumAetUiButtonDirective } from '../button/tumaet-ui-button.directive';
import { TumAetUiMenuComponent } from './tumaet-ui-menu.component';
import { TumAetUiMenuGroupComponent } from './tumaet-ui-menu-group.component';
import { TumAetUiMenuItemDirective } from './tumaet-ui-menu-item.directive';
import { TumAetUiMenuSeparatorComponent } from './tumaet-ui-menu-separator.component';
import { TumAetUiMenuTriggerDirective } from './tumaet-ui-menu-trigger.directive';

const meta = preview.meta({
    title: 'Navigation/Menu',
    component: TumAetUiMenuComponent,
    subcomponents: { TumAetUiMenuTriggerDirective, TumAetUiMenuItemDirective, TumAetUiMenuGroupComponent, TumAetUiMenuSeparatorComponent },
    parameters: { docs: { source: { code: '' } }, controls: { disable: true } },
    decorators: [
        moduleMetadata({
            imports: [TumAetUiButtonDirective, TumAetUiMenuGroupComponent, TumAetUiMenuItemDirective, TumAetUiMenuSeparatorComponent, TumAetUiMenuTriggerDirective],
        }),
    ],
    render: () => ({
        template: `
            <button tumAetUiButton [tumAetUiMenuTrigger]="actions">Course actions</button>
            <ng-template #actions>
                <tumaet-ui-menu aria-label="Course actions">
                    <tumaet-ui-menu-group label="Participants">
                        <button tumAetUiMenuItem>Add students</button>
                        <button tumAetUiMenuItem>Add tutors</button>
                        <button tumAetUiMenuItem [disabled]="true">Add editors</button>
                    </tumaet-ui-menu-group>
                    <tumaet-ui-menu-separator />
                    <a tumAetUiMenuItem href="https://docs.artemis.cit.tum.de" target="_blank" rel="noreferrer">Open documentation</a>
                </tumaet-ui-menu>
            </ng-template>
        `,
    }),
});

export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component, signal } from '@angular/core';
import { TumAetUiButtonDirective } from '@tumaet/ui-angular/button';
import { TumAetUiMenuComponent, TumAetUiMenuGroupComponent, TumAetUiMenuItemDirective, TumAetUiMenuSeparatorComponent, TumAetUiMenuTriggerDirective } from '@tumaet/ui-angular/menu';

@Component({
    selector: 'app-example',
    imports: [TumAetUiButtonDirective, TumAetUiMenuComponent, TumAetUiMenuGroupComponent, TumAetUiMenuItemDirective, TumAetUiMenuSeparatorComponent, TumAetUiMenuTriggerDirective],
    template:
        '<button type="button" tumAetUiButton [tumAetUiMenuTrigger]="actions">Course actions</button>' +
        '<ng-template #actions>' +
        '  <tumaet-ui-menu aria-label="Course actions">' +
        '    <tumaet-ui-menu-group label="Participants">' +
        '      <button tumAetUiMenuItem (triggered)="addStudents()">Add students</button>' +
        '      <button tumAetUiMenuItem (triggered)="addTutors()">Add tutors</button>' +
        '      <button tumAetUiMenuItem [disabled]="true">Add editors</button>' +
        '    </tumaet-ui-menu-group>' +
        '    <tumaet-ui-menu-separator />' +
        '    <a tumAetUiMenuItem href="https://docs.artemis.cit.tum.de" target="_blank" rel="noreferrer">Open documentation</a>' +
        '  </tumaet-ui-menu>' +
        '</ng-template>' +
        '<p role="status">{{ action() }}</p>',
})
export class ExampleComponent {
    readonly action = signal('');

    addStudents(): void {
        this.action.set('Adding students');
    }

    addTutors(): void {
        this.action.set('Adding tutors');
    }
}`,
            },
        },
    },
});

/** Opening the menu moves focus onto the first entry, so it can be driven from the keyboard alone. */
export const Opened = meta.story({
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Course actions' }));

        const menu = await screen.findByRole('menu', { name: 'Course actions' });
        await expect(within(menu).getByRole('group', { name: 'Participants' })).toBeInTheDocument();
        await expect(within(menu).getByRole('menuitem', { name: 'Add students' })).toHaveFocus();
    },
});

/**
 * Separators divide a longer menu and a group puts related entries under a visible label. Neither is an entry: the arrow
 * keys move from "Settings" straight to "English".
 */
export const SeparatorsAndGroup = meta.story({
    render: () => ({
        template: `
            <button tumAetUiButton [tumAetUiMenuTrigger]="account">Account</button>
            <ng-template #account>
                <tumaet-ui-menu aria-label="Account">
                    <button tumAetUiMenuItem>Settings</button>
                    <tumaet-ui-menu-separator />
                    <tumaet-ui-menu-group label="Language">
                        <button tumAetUiMenuItem>English</button>
                        <button tumAetUiMenuItem>Deutsch</button>
                    </tumaet-ui-menu-group>
                    <tumaet-ui-menu-separator />
                    <button tumAetUiMenuItem>Sign out</button>
                </tumaet-ui-menu>
            </ng-template>
        `,
    }),
    play: async ({ canvas, userEvent }) => {
        await userEvent.click(canvas.getByRole('button', { name: 'Account' }));

        const menu = await screen.findByRole('menu', { name: 'Account' });
        await expect(within(menu).getAllByRole('separator')).toHaveLength(2);
        const group = within(menu).getByRole('group', { name: 'Language' });
        await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Settings' })).toHaveFocus());
        await userEvent.keyboard('{ArrowDown}');
        await expect(within(group).getByRole('menuitem', { name: 'English' })).toHaveFocus();
    },
});

/**
 * The arrow keys move through every entry, including a disabled one, which is announced as unavailable, and Escape
 * returns focus to the trigger.
 */
export const KeyboardNavigation = meta.story({
    tags: ['!dev', '!autodocs'],
    play: async ({ canvas, userEvent }) => {
        const trigger = canvas.getByRole('button', { name: 'Course actions' });
        await userEvent.tab();
        await expect(trigger).toHaveFocus();
        await userEvent.keyboard('{ArrowDown}');

        const menu = await screen.findByRole('menu', { name: 'Course actions' });
        await waitFor(() => expect(within(menu).getByRole('menuitem', { name: 'Add students' })).toHaveFocus());
        await userEvent.keyboard('{ArrowDown}{ArrowDown}');
        const disabled = within(menu).getByRole('menuitem', { name: 'Add editors' });
        await expect(disabled).toHaveFocus();
        await expect(disabled).toHaveAttribute('aria-disabled', 'true');

        await userEvent.keyboard('{End}');
        await expect(within(menu).getByRole('menuitem', { name: 'Open documentation' })).toHaveFocus();

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(menu).not.toBeInTheDocument());
        await expect(trigger).toHaveFocus();
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    },
});

/**
 * A menu followed by another control. A click outside closes the menu, and Tab closes it and moves on from the trigger
 * to the next control, as for a native select. Both need real pointer and key events, so
 * `.storybook/tests/menu-dismissal.spec.ts` checks them on this story in the browser.
 */
export const Dismissal = meta.story({
    tags: ['!dev', '!autodocs'],
    render: () => ({
        template: `
            <div style="display: flex; gap: 0.5rem">
                <button tumAetUiButton [tumAetUiMenuTrigger]="actions">Course actions</button>
                <button tumAetUiButton variant="outlined">Next control</button>
            </div>
            <ng-template #actions>
                <tumaet-ui-menu>
                    <button tumAetUiMenuItem>Add students</button>
                    <button tumAetUiMenuItem>Add tutors</button>
                </tumaet-ui-menu>
            </ng-template>
        `,
    }),
});
