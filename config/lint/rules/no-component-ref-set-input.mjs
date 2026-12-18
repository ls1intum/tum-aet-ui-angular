import { ESLintUtils } from '@typescript-eslint/utils';

const createRule = ESLintUtils.RuleCreator(() => '');

/**
 * Forbids using `setInput` of a component reference in client PRODUCTION code.
 *
 * `ComponentRef.setInput(name: string, value: unknown)` identifies the input by a plain string and accepts any value, so
 * the compiler cannot catch a misspelled or removed input or a value of the wrong type. At runtime Angular only logs
 * NG0303 with `console.error` (it does not throw), and nothing at all in production, so the component silently keeps
 * its default and the bug surfaces far from its cause.
 *
 * Preferred, in this order:
 *   1. Declare the component in a template. When the set of components is closed and known, a `@switch` over the
 *      alternatives is type checked by the template compiler, including every input name and value.
 *   2. For a dynamically created component, use the typed `setInputs` helper in `src/lib/internal/set-inputs.ts`.
 *
 * Every access to a member named `setInput` is reported, not only direct calls, so that aliasing the method
 * (`const set = ref.setInput`), destructuring it (`const { setInput } = ref`) and calling it through `call`, `apply` or
 * `bind` cannot get around the rule. The typed wrappers themselves are the only places that disable this rule. Test code
 * (`*.spec.ts`) is exempt: it sets inputs on fixtures and the blast radius is the test.
 */
export default createRule({
    name: 'no-component-ref-set-input',
    meta: {
        type: 'problem',
        docs: {
            description:
                'Forbid using the `setInput` member of a component reference in client production code, because the input name and the value are not type checked. Allowed only in *.spec.ts test files.',
        },
        messages: {
            noSetInput: 'Declare the component in a template or use `setInputs` from `src/lib/internal/set-inputs.ts` so TypeScript checks input names and values.',
        },
        schema: [],
    },
    defaultOptions: [],
    create(context) {
        // Normalize Windows backslashes so the path check works across operating systems.
        const filename = (context.filename ?? context.getFilename()).replaceAll('\\', '/');
        if (filename.endsWith('.spec.ts')) {
            return {};
        }

        // The name a key spells out: `x.name`, `x?.name`, `x['name']` and x[`name`]. Undefined for a dynamic key.
        const staticName = (property, computed) => {
            if (!computed) {
                return property.type === 'Identifier' ? property.name : undefined;
            }
            if (property.type === 'Literal' && typeof property.value === 'string') {
                return property.value;
            }
            if (property.type === 'TemplateLiteral' && property.expressions.length === 0) {
                return property.quasis[0].value.cooked;
            }
            return undefined;
        };

        return {
            // `ref.setInput`, `ref?.setInput`, `ref['setInput']`, `ref.setInput!` and the targets of `.call`, `.apply` and `.bind`.
            MemberExpression(node) {
                if (staticName(node.property, node.computed) === 'setInput') {
                    context.report({ node: node.property, messageId: 'noSetInput' });
                }
            },
            // `const { setInput } = ref` and `({ setInput: set } = ref)`.
            Property(node) {
                if (node.parent?.type === 'ObjectPattern' && staticName(node.key, node.computed) === 'setInput') {
                    context.report({ node: node.key, messageId: 'noSetInput' });
                }
            },
        };
    },
});
