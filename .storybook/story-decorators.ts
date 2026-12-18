import { componentWrapperDecorator } from '@storybook/angular-vite';

export const formStoryDecorator = componentWrapperDecorator((story) => `<div class="tumaet-ui-story-form">${story}</div>`);
export const inlineControlStoryDecorator = componentWrapperDecorator((story) => `<div class="tumaet-ui-story-inline-control">${story}</div>`);

let instance = 0;

/** Inline Docs can mount the same story twice. Each label needs a distinct target. */
export function storyId(prefix: string): string {
    return `${prefix}-${++instance}`;
}
