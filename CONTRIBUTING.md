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

A
new package API needs a reusable design-system responsibility and a concrete consumer;
keep application policy in the application. Build reusable behavior on native HTML, Angular Aria, or stable
Angular CDK primitives. Document unsupported public behavior beside the API declaration.

Package components use standalone declarations, signal APIs, `ChangeDetectionStrategy.OnPush`,
native input coercion, and semantic Tailwind utilities. Prefer stable native controls, Angular Aria,
and CDK behavior over custom keyboard, focus, overlay, or selection machinery.

Tests should assert public behavior: accessible role and name, keyboard interaction, focus changes,
disabled behavior, emitted values, and forms integration. Avoid tests that restate implementation
details or static class maps.

### Accessibility foundation

Composite widgets build on [Angular Aria](https://angular.dev/guide/aria/overview) (`@angular/aria`),
Angular's headless accessibility directives. Aria owns the roles, the ARIA state, roving focus,
keyboard navigation, and typeahead; the package adds the styling and the TUM AET UI API on top. The
menu, the tabs, and the accordion are built this way. Aria ships the same widgets for comboboxes, grids,
listboxes, toolbars, and trees, so reach for it before writing keyboard handling for one of those.
The CDK still provides what aria leaves to the host, such as the overlay that positions an open
menu.

A package component composes an aria directive in one of two ways. It applies the directive as a
host directive when the component never has to set one of the directive's inputs itself: the tab
list, the tabs container, the menu surface, the menu item, and the accordion work this way; the accordion panel applies aria's
trigger and panel in its own template, where it binds their inputs like any other directive. Angular cannot bind a
host directive's input from the host, so when the component must supply or reshape an input, it
extends the aria class instead and overrides that input. The menu trigger extends the aria trigger
because the menu it opens only exists once its template has been rendered, and because a disabled
menu button stays natively disabled. The tab extends the aria tab because aria keys tabs by string
while `tumaet-ui-tab` accepts numbers as well. An override keeps the type of the aria member, because
the external consumer test compiles the published declarations without skipping library checks;
`tumaet-ui-tab` therefore moves aria's `value` input to an internal name and binds its own `value`
under the public one. Such an override works only because aria reads its inputs lazily through
`this`; each subclass states in a comment what it relies on, so a test that fails after an aria
update points at the cause.

Aria's other inputs keep their defaults unless an application binds them, and two of those
defaults shape the behavior. A disabled menu item or tab stays focusable: the arrow keys reach it,
assistive technology announces it as unavailable, and it cannot be chosen, as the
[WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_disabled_controls)
recommend. A tab is selected as soon as it receives focus. A tab list without panels remains
supported for switching a view the application renders itself; `tumaet-ui-tabs` then gives each tab an
empty, hidden placeholder panel, which only keeps aria from reporting a missing panel in
development mode.

Aria opens a menu from Enter and Space on keydown and cancels the key, so a keyboard user produces
no `click` on the trigger. React to a menu with the trigger's `menuOpened` output and to a chosen
entry with its `triggered` output, never with a `(click)` handler on the trigger.

Aria has no primitive for dividing a menu. `tumaet-ui-menu-separator` and `tumaet-ui-menu-group` are
plain elements with the `separator` and `group` roles; a group is named by its visible `label`. They
are not entries, so the arrow keys, Home, End and typeahead pass over them. Use them instead of
hand-written dividers and headings inside a menu.

Each host carries the attribute aria's test harnesses look for, so tests in the package and in
applications can drive TUM AET UI menus, tabs and accordions with `MenuHarness` from
`@angular/aria/menu/testing`, `TabsHarness` from `@angular/aria/tabs/testing`, and `AccordionHarness`
from `@angular/aria/accordion/testing`. A closed TUM AET UI menu is not in the document, and
`MenuHarness` finds a trigger through the rendered menu, so `MenuHarness.open()` and the
`triggerText` filter only work once the menu is open: click the trigger first, then load the
harness. Prefer the harness over hand-written DOM queries when it covers the interaction.

`@angular/aria` requires exactly the `@angular/cdk` version it was released with. The package
declares both as peers with the same minimum, so an application installs one copy of each; keep
them on the same version when upgrading. `package.json` pins both for development, and they move together.

### Stories

Colocate each top-level consumer story with its component or directive. Document supporting pieces
of a composite API, such as tab panels or sortable columns, as subcomponents of that story. Use [CSF 4](https://storybook.js.org/docs/writing-stories/csf/upgrade)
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

Add a `play` function for browser-only behavior such as focus, keyboard navigation, overlays, or
dismissal. Hide a tested story from the sidebar and AutoDocs only when the interaction is valuable
but its final state is not a useful reference; do not create hidden duplicates of unit tests. Query
by accessible role and name. Do not assert CSS classes, duplicate unit-test matrices, add snapshots,
or disable accessibility rules to make a story pass.

To review a pull request, download the tested Storybook from the CI run summary. Extract the archive and run
`python3 -m http.server 6006 --bind 127.0.0.1` next to `index.html`. Open <http://127.0.0.1:6006/>. The preview
contains code from the proposed changes. Only run builds you trust.

## Local workflow

Use the Node version in `.nvmrc` and the pnpm version in `packageManager` (`corepack enable`). After `pnpm install`, install Chromium
for the browser tests, and repeat this after upgrading Playwright:

```bash
pnpm exec playwright install --with-deps --only-shell chromium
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
and exercise forms, icons, dialog focus and theme overrides in Chromium. Server-side rendering is not supported.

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
