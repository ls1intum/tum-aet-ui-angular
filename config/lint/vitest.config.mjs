// Plain Node tests of the lint rules, the repository contracts and the release policy: `pnpm test:rules`.
import { defineConfig } from 'vitest/config';

export default defineConfig({
    test: {
        include: ['config/**/*.spec.mjs', 'scripts/**/*.spec.mjs'],
        environment: 'node',
    },
});
