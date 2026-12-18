# Contributing to TUM AET UI

TUM AET UI (`@tumaet/ui-angular`) is the Angular component library of the Applied Education Technologies research group at TUM.
Artemis is its main consumer; Artemis installs released versions from npm. This guide covers how to change the kit. Releases are in
[RELEASING.md](RELEASING.md).

Keep the kit small. A new input, output or component needs a reusable design-system responsibility and a concrete consumer, and it
should not exist for one feature of one application. Prefer content projection, template slots and theme tokens over new boolean
inputs. Application policy stays in the application.

## Ownership boundary

Package code:

- imports only its declared dependencies;
- exposes supported contracts through one entry point per component directory (`src/lib/<directory>/index.ts`, listed in the `exports` of
  `package.json`) and through `src/public-api.ts`, which exports the same symbols from the package root;
- uses package-owned translation keys and `--tumaet-ui-*` theme properties;
- contains no application routes, services, application-owned theme properties or translation keys, or
  request models.

Application adapters live in the application (in Artemis: `src/main/webapp/app/shared-ui/tum-aet-ui-integration`). Applications
import package symbols from the entry point of their component (`@tumaet/ui-angular/button`); the Artemis linter rejects the package
root and every other path.

The package has its own version and GitHub release notes. Repository code owners review its public contract;
npm organization maintainers approve releases.

## Adding or changing a component

Start with the native HTML element that matches the interaction. A checkbox remains an input and a link keeps its
`href`. For composite behavior, use the [Angular UI SDK](https://ui-sdk.dev/docs/angular) version pinned in this checkout.
The matching reference ships in `node_modules/@ui-sdk/angular/docs`.

- **Names.** Prefix public components, directives, services and types with `TumAetUi`. Use `tumaet-ui-*` for elements and
  `tumAetUi*` for attribute selectors and projection markers. Keep the SDK's own `ui*` selectors and bindings.
- **Composition.** When callers own the markup, group the SDK declarations in a readonly tuple named `TumAetUi<Family>Parts`.
  Export it from the entry point. Follow [Tabs](src/lib/tabs/tumaet-ui-tabs.parts.ts) for the file name and Angular import.
  Let the SDK manage keys, focus and ARIA relationships.
- **Angular integration.** Add a component when it owns a contract such as a typed form value, translated validation or
  dynamic content. [Select](src/lib/select) supports Angular forms and also exports its parts for custom markup.
  Use standalone declarations, signal APIs, `ChangeDetectionStrategy.OnPush` and native input coercion.
- **Custom interactions.** Read part state or call the SDK handle before adding a second state variable or keyboard handler.
  [Paginator](src/lib/paginator/tumaet-ui-paginator.component.html) uses the pagination handle on native buttons.
  For a new interaction, [compose Core behaviors](https://ui-sdk.dev/docs/core/compose-behaviors).
  [Chart navigation](src/lib/chart/chart-navigation.ts) defines focus and selection in Core.
  The [Angular directives](src/lib/chart/tumaet-ui-chart-navigation.directive.ts) bind those behaviors to the plot and its marks.
- **Styling.** Target documented slots and state attributes. Scope shared part rules under `:where([data-tumaet])` in
  the entry's `sdk.css`. Import it in [src/sdk.css](src/sdk.css) so the same rules style direct parts and Angular components.
  For parts used only inside a component, load [parts.css](src/lib/panel/parts.css) through its `styleUrls` so
  consumers only pay for the controls they use. Keep Angular host layout in the component stylesheet.
  Use semantic tokens, logical properties and explicit classes for visual variants.
  Changing how a control gets its accessible name must not change its appearance.
- **Verification.** Exercise the accessible name, focus after dismissal, one event per user action and form values after
  the options change. Test the behavior with a keyboard in a browser. For virtual rows, check a deep scroll, a resize and a shorter list.
- **Dependencies.** Use native elements and projected application content first. The package check compares imports in the
  built JavaScript and type declarations with the runtime dependencies and peers. Check bundle cost in the production consumer.

### Stories

Colocate each top-level consumer story with its component or directive. Document supporting pieces
of a composite API, such as sortable columns, as subcomponents of that story. Use [CSF 4](https://storybook.js.org/docs/writing-stories/csf/upgrade)
with the shared preview. Define the component with `preview.meta()` and export named `meta.story()` calls.
Keep tags and play functions visible to the indexer. See [Button](src/lib/button/tumaet-ui-button.component.stories.ts)
for projected content and [Dialog](src/lib/dialog/tumaet-ui-dialog.component.stories.ts) for controlled visibility.

Give each component a standalone Angular example on its primary story. Use public package subpaths, no workspace aliases.
Set `parameters.docs.source.code` to a literal TypeScript example and `parameters.docs.canvas.sourceState` to `hidden` so
readers can reveal it. Use `code: ''` on the meta to suppress generated source for playground variants and test fixtures.
The example represents the initial state. Controls change the live preview independently.
Keep configuration in `.storybook` and application code outside stories.

Start the class JSDoc with the problem the component solves. Give each visible story a short JSDoc comment explaining
when to choose that variant or what changes when someone interacts with it. Keep test setup in the test. Write
the public description in Markdown, using backticks for identifiers. Storybook displays inline JSDoc links as plain text.

The [AutoDocs template](.storybook/component-docs.tsx) renders the primary example once, followed by its variants.
For a composition demo, set `tags: ['sdk-parts']` on the meta and link to the SDK parts from the class description.
This keeps inputs of the demo host out of the public API reference.
The controls edit example arguments. The reference tables list Angular inputs and outputs for each part of the component,
including the outputs from `model()`. Storybook 11 exposes these through its internal docgen service. When upgrading,
check the built reference pages with `pnpm storybook:validate`. Keep published story IDs stable when moving a page.

Prefer an args-driven default story and only the additional states that expose a meaningful visual
or behavioral contract. Let Storybook render the component directly when inputs and outputs are
enough. Use an Angular template only when the public contract requires projection, a directive host,
forms, a `TemplateRef`, or compound components. Use args for initial state and Controls. Keep
interaction state in Angular bindings when a transition depends on preserving the rendered element;
updating Storybook args rerenders an inline AutoDocs story.

Stories should provide the minimum realistic context needed to understand the contract. A
presentation wrapper may arrange an example but must not repair or restyle the component. Expose
meaningful serializable controls; keep callbacks, templates, and framework objects read-only.
Source JSDoc is the canonical description for non-obvious inputs and outputs. Test compact, narrow,
dark, reduced-motion, or right-to-left conditions only when they affect the contract.

Open a public story and reload it. It should show the requested state without typing, clicking or moving focus for the reader.
Set initial state through inputs or SDK defaults. Attach browser interactions with
`Example.test('describes the behavior', { tags: ['!dev', '!manifest'] }, async ({ canvas, userEvent }) => { … })`
as in [Panel](src/lib/panel/tumaet-ui-panel.component.stories.ts). The browser suite runs the example and its tests separately.
Reserve `play` for fixtures that need their own setup and carry `!dev`, `!autodocs` and `!manifest`.
Query by accessible role and name. Avoid duplicate unit checks, CSS class assertions and snapshots. Keep accessibility rules enabled.

To review a pull request, download the tested Storybook from the CI run summary. Extract the archive and run
`python3 -m http.server 6006 --bind 127.0.0.1` next to `index.html`. Open <http://127.0.0.1:6006/>. The preview
contains code from the proposed changes. Only run builds you trust.

## Local workflow

Use the Node version in `.nvmrc` and the pnpm version in `packageManager` (`corepack enable`). After `pnpm install`, install the Playwright browsers
for the browser tests, and repeat this after upgrading Playwright:

```bash
pnpm exec playwright install --with-deps --only-shell chromium firefox webkit
```

| Command                                     | Purpose                                                                   |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `pnpm check`                                | Format check, TypeScript, template and CSS lint, story type check         |
| `pnpm validate:component button`            | Button unit tests, style preparation and Chromium stories in both themes  |
| `pnpm test`                                 | Unit tests with Angular's Vitest runner                                   |
| `pnpm test:coverage`                        | Unit tests with the coverage thresholds of CI                             |
| `pnpm storybook`                            | Build the styles and start Storybook on port 6006                         |
| `pnpm storybook:test`                       | Stories and accessibility checks in Chromium, light and dark              |
| `pnpm storybook:validate`                   | Story type check, story tests, Storybook build and AutoDocs tests         |
| `pnpm lint`, `pnpm lint:css`, `pnpm format` | Oxlint and ESLint, Stylelint, Prettier                                    |
| `pnpm test:rules`                           | Tests of the lint rules, the package contract and the release policy      |
| `pnpm pack:check`                           | Build and validate the package tarball with publint and AreTheTypesWrong  |
| `pnpm test:consumer minimum` / `latest`     | Install the tarball into a fresh Angular app with minimum or latest peers |
| `pnpm validate`                             | Everything CI runs, in order                                              |

Use a public entry name such as `select` or `date-picker` without a package prefix. The component check runs the suites in that directory.
It identifies entries with only one suite and fails on unknown names or empty directories. Use `pnpm validate` for changes that span components.

Angular peer ranges start at the development versions in `package.json` that build the library. Other peer ranges must include their
development versions; development upgrades do not require raising the consumer minimums. `pnpm test:rules` checks these constraints.
After building Storybook, append `--storybook` to either consumer command to compile the public examples with strict Angular templates. CI and `pnpm validate` do this for both peer sets.
The consumer tests install the tarball outside the repository with strict peer resolution, build an Angular production application,
and exercise forms, icons, dialog focus and theme overrides in Chromium, Firefox and WebKit. Server-side rendering is not supported.

`pnpm pack:check` writes the validated tarball and its integrity metadata to `build/package`. publint and AreTheTypesWrong are not
dependencies: `pack.mjs` fetches them with `pnpm dlx` at the versions it declares. Consumer failures keep the npm manifest, the
resolved lockfile and browser diagnostics under `build/test-results/consumer`; CI uploads them as artifacts.

## Trying a change in an application

Before a release, an application can try a change in two ways:

- Install the tarball that `pnpm pack:check` wrote to `build/package`, for example `pnpm add ../tum-aet-ui-angular/build/package/<file>.tgz`.
  Do not commit that dependency.
- Release a prerelease such as `0.5.0-rc.1` on the `next` dist tag (see [RELEASING.md](RELEASING.md)) and install `@tumaet/ui-angular@next`.

## Pull requests

Open pull requests against `main`. Describe the problem, the change to the public contract (inputs, outputs, selectors, theme
properties, translation keys) and how you checked it; add a screenshot for a visual change. Add a line to the `Unreleased` section of
`CHANGELOG.md` for every change a consumer notices. Before 1.0, an incompatible change increments the minor version.
