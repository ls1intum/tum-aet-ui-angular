import preview from '../.storybook/preview';

const meta = preview.meta({
    tags: ['!manifest'],
    id: 'introduction',
    title: 'Guides/Get started',
});

export const ThemeContext = meta.story({
    tags: ['!autodocs', '!dev', '!test'],
    render: () => ({ template: '' }),
});
