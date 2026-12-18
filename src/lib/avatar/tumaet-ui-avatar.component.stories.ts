import preview from '../../../.storybook/preview';
import { expect, waitFor } from 'storybook/test';
import { TumAetUiAvatarComponent } from './tumaet-ui-avatar.component';

const meta = preview.meta({
    title: 'Data Display/Avatar',
    component: TumAetUiAvatarComponent,
    args: { name: 'Ada Lovelace', size: 'default', decorative: false },
    argTypes: {
        size: { control: 'inline-radio', options: ['small', 'default', 'large'] },
        imageUrl: { control: 'text' },
    },
    parameters: { docs: { source: { code: '' } } },
});

/** Supply the full name so the initials have an accessible alternative. */
export const Initials = meta.story({
    parameters: {
        docs: {
            canvas: { sourceState: 'hidden' },
            source: {
                code: `import { Component } from '@angular/core';
import { TumAetUiAvatarComponent } from '@tumaet/ui-angular/avatar';

@Component({
    selector: 'app-example',
    imports: [TumAetUiAvatarComponent],
    template: '<tumaet-ui-avatar name="Ada Lovelace" />',
})
export class ExampleComponent {}`,
            },
        },
    },
});

/** Set `imageUrl` to display a portrait. The avatar still uses `name` as its accessible label. */
export const Portrait = meta.story({
    args: {
        imageUrl:
            'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"%3E%3Crect width="48" height="48" fill="%230065bd"/%3E%3Ctext x="24" y="30" text-anchor="middle" fill="white" font-size="20"%3EAL%3C/text%3E%3C/svg%3E',
    },
});

Portrait.test('shows the loaded portrait alone', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const avatar = canvas.getByRole('img', { name: 'Ada Lovelace' });
    await waitFor(async () => {
        await expect(avatar.querySelector('img')).toBeVisible();
        await expect(avatar).toHaveTextContent(/^$/);
    });
});

/** If the portrait fails to load, the initials return. Changing `imageUrl` lets the avatar try again. */
export const ImageError = meta.story({
    args: { imageUrl: '/missing-portrait.png' },
});

ImageError.test('keeps initials when the portrait fails', { tags: ['!dev', '!manifest'] }, async ({ canvas }) => {
    const avatar = canvas.getByRole('img', { name: 'Ada Lovelace' });
    await waitFor(() => expect(avatar).toHaveAttribute('data-loading-status', 'error'));
    await expect(avatar.querySelector('img')).not.toBeVisible();
    await expect(avatar).toHaveTextContent('AL');
});

/** The initials retain accents, so Änne Öztürk appears as ÄÖ even at the small size. */
export const AccentedInitials = meta.story({ args: { name: 'Änne Öztürk', size: 'small' } });
