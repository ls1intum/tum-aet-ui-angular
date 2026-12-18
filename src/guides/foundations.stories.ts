import preview from '../../.storybook/preview';
import { moduleMetadata } from '@storybook/angular-vite';
import { TumAetUiTagComponent } from '../lib/tag/tumaet-ui-tag.component';

const meta = preview.meta({
    tags: ['!manifest'],
    id: 'foundations',
    title: 'Guides/Foundations',
    decorators: [moduleMetadata({ imports: [TumAetUiTagComponent] })],
});

/** Compare the words first. Status must still be readable when color is unavailable. */
export const StatusLabels = meta.story({
    tags: ['!autodocs'],
    render: () => ({
        template: `
            <div style="display: flex; flex-wrap: wrap; gap: calc(var(--tumaet-ui-spacing) * 2)">
                <tumaet-ui-tag severity="info" value="In progress" />
                <tumaet-ui-tag severity="warn" value="Due soon" />
                <tumaet-ui-tag severity="success" value="Submitted" />
            </div>
        `,
    }),
});
