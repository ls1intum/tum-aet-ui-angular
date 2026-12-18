import { expect } from 'storybook/test';
import { moduleMetadata } from '@storybook/angular-vite';
import preview from '../../../.storybook/preview';
import { TumAetUiListComponent } from './tumaet-ui-list.component';
import { TumAetUiListItemDirective } from './tumaet-ui-list-item.directive';
import { TumAetUiListItemActionDirective } from './tumaet-ui-list-item-action.directive';
import { TumAetUiToggleSwitchComponent } from '../toggle-switch/tumaet-ui-toggle-switch.component';

const meta = preview.meta({
    title: 'Data Display/List',
    component: TumAetUiListComponent,
    subcomponents: { ListItem: TumAetUiListItemDirective, ListItemAction: TumAetUiListItemActionDirective },
    decorators: [moduleMetadata({ imports: [TumAetUiListItemDirective, TumAetUiListItemActionDirective, TumAetUiToggleSwitchComponent] })],
    args: { ariaLabel: 'Account information' },
    argTypes: { ariaLabelledBy: { control: false } },
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-list [ariaLabel]="ariaLabel" style="width: min(28rem, 100%);">
                <li tumAetUiListItem>
                    <span style="font-weight: 600;">Full name</span>
                    <span>Ada Lovelace</span>
                </li>
                <li tumAetUiListItem>
                    <span style="font-weight: 600;">Login</span>
                    <span>ab12cde</span>
                </li>
                <li tumAetUiListItem>
                    <span style="font-weight: 600;">Joined</span>
                    <span>17 May 2021</span>
                </li>
            </tumaet-ui-list>
        `,
    }),
    parameters: { docs: { source: { code: '' } } },
});

/** Use one `li` with `tumAetUiListItem` per field. Each value appears below its label. */
export const Default = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiListComponent, TumAetUiListItemDirective } from '@tumaet/ui-angular/list';

@Component({
    selector: 'app-example',
    imports: [TumAetUiListComponent, TumAetUiListItemDirective],
    template:
        '<tumaet-ui-list ariaLabel="Account information">' +
        '<li tumAetUiListItem><strong>Full name</strong><span>Ada Lovelace</span></li>' +
        '<li tumAetUiListItem><strong>Login</strong><span>ab12cde</span></li>' +
        '<li tumAetUiListItem><strong>Joined</strong><span>17 May 2021</span></li>' +
        '</tumaet-ui-list>',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Put `tumAetUiListItemAction` on a link to make the whole row clickable. Setting `active` marks the current page with `aria-current`. */
export const Navigation = meta.story({
    args: { ariaLabel: 'User settings' },

    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-list [ariaLabel]="ariaLabel" style="width: min(20rem, 100%);">
                <li tumAetUiListItem><a tumAetUiListItemAction href="#account" [active]="true">Account information</a></li>
                <li tumAetUiListItem><a tumAetUiListItemAction href="#ssh">SSH keys</a></li>
                <li tumAetUiListItem><a tumAetUiListItemAction href="#passkeys">Passkeys</a></li>
            </tumaet-ui-list>
        `,
    }),
});

Navigation.test('keeps the current page in the link tab order', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => {
    const current = canvas.getByRole('link', { name: 'Account information' });
    await expect(current).toHaveAttribute('aria-current', 'page');
    await userEvent.tab();
    await expect(current).toHaveFocus();
    await userEvent.tab();
    await expect(canvas.getByRole('link', { name: 'SSH keys' })).toHaveFocus();
});

/** Set `inline` to place a switch beside its label. Give the switch the same accessible name as the visible text. */
export const WithControls = meta.story({
    args: { ariaLabel: 'Notification settings' },
    render: (args) => ({
        props: args,
        template: `
            <tumaet-ui-list [ariaLabel]="ariaLabel" style="width: min(28rem, 100%);">
                <li tumAetUiListItem inline>
                    <span>Exercise released</span>
                    <tumaet-ui-toggle-switch ariaLabel="Exercise released" />
                </li>
                <li tumAetUiListItem inline>
                    <span>New reply in a thread you follow</span>
                    <tumaet-ui-toggle-switch ariaLabel="New reply in a thread you follow" />
                </li>
            </tumaet-ui-list>
        `,
    }),
});
