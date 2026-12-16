import stylelint from 'stylelint';
import { describe, expect, it } from 'vitest';

const component = 'src/lib/example/example.component.css';

describe('package CSS custom properties', () => {
    it.each([
        [component, '--tumaet-ui-missing'],
        ['tailwind.css', '--tumaet-ui-missing'],
        ['tailwind-theme.css', '--tumaet-ui-missing'],
        // A theme being edited must stand on its own, even if the missing declaration is still on disk.
        ['themes.css', '--tumaet-ui-hover-background'],
    ])('rejects unresolved references in %s', async (codeFilename, property) => {
        const code = `:root {
            /* ${property}: currentcolor; */
            --example: color-mix(in srgb, var(${property}) 60%, transparent);
        }`;
        const { results } = await stylelint.lint({ code, codeFilename });

        expect(results[0].warnings).toMatchObject([{ rule: 'no-unknown-custom-properties', text: expect.stringContaining(property) }]);
    });

    it('allows theme tokens, component-local properties and optional host overrides with a fallback', async () => {
        const code = `:host {
            --surface: var(--tumaet-ui-content-background);

            background: var(--host-background, var(--surface));
        }`;
        const { results } = await stylelint.lint({ code, codeFilename: component });

        expect(results[0].warnings).toEqual([]);
    });
});
