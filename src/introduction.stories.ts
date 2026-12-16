import preview from '../.storybook/preview';

const meta = preview.meta({
    tags: ['!manifest'],
    title: 'Introduction',
});

export const ThemeContext = meta.story({
    tags: ['!autodocs', '!dev', '!test'],
    render: () => ({ template: '' }),
});
