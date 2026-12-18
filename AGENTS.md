# TUM AET UI for Angular

Angular components of the AET design system, published as `@tumaet/ui-angular`. Artemis consumes released versions from npm;
the React implementation is [ls1intum/tum-aet-ui-react](https://github.com/ls1intum/tum-aet-ui-react) and shares tokens and class
names with this package.

Read [CONTRIBUTING.md](CONTRIBUTING.md) before changing a component and [RELEASING.md](RELEASING.md) before a release.

## Rules

- Keep the package small. A new input, output or component needs a reusable design-system responsibility and a concrete consumer; it
  does not exist for one feature of one application. Prefer content projection, template slots and theme tokens over boolean inputs.
- No application code: no routes, services, application translation keys or `--artemis-*` properties. Package text uses
  `tumAetUi.*` keys with English defaults; theme properties use the `--tumaet-ui-*` prefix and the reference themes in `themes.css`.
- Standalone components, signal APIs (`input`, `output`, `model`, `viewChild`), `ChangeDetectionStrategy.OnPush`, and no
  `ngOnChanges`. Consumers run zoneless: a field that a template reads and that changes must be a signal.
- Build on native HTML, Angular Aria and stable Angular CDK primitives before writing keyboard, focus, overlay or selection handling.
- Template classes use the `tumaet:` Tailwind prefix and logical utilities (`ms-2`, not `ml-2`); colours come from tokens.
- Every public entry point is a component directory listed in the `exports` of `package.json`, with explicit exports in its
  `index.ts`, repeated in `src/public-api.ts`. `pnpm test:rules` checks this.
- Stories are colocated, use CSF 4 with `preview.meta()` and `meta.story()`, query by role and name in `play` functions, and never disable
  accessibility rules to pass. Class JSDoc is the description on the docs page; member JSDoc describes inputs and outputs.
- Add a line to `CHANGELOG.md` under `Unreleased` for every change a consumer notices.

## Checks

For fast feedback use `pnpm check` and `pnpm validate:component <name>` with a public entry name such as `select`.
The latter prepares styles before running both browser themes. For entries with only one suite, it runs that suite and reports which one is absent.

| Change                         | Run                                                                                            |
| ------------------------------ | ---------------------------------------------------------------------------------------------- |
| Component code or template     | `pnpm test`, `pnpm lint`, `pnpm storybook:test src/lib/<name>/` when the component has stories |
| Styles or themes               | `pnpm lint:css`, `pnpm build`, the story tests of the component                                |
| Stories or docs                | `pnpm storybook:validate`                                                                      |
| Package manifest, build, peers | `pnpm pack:check`, `pnpm test:consumer minimum`, `pnpm test:consumer latest`                   |
| Lint rules, release scripts    | `pnpm test:rules`                                                                              |

Run one unit test file with `pnpm exec ng test tum-aet-ui --no-watch --include '**/<file>.spec.ts'`; plain `vitest run` does not
compile Angular components. In story `play` functions, wrap DOM assertions after `fireEvent` in `waitFor` (the stories run
zoneless), and pass `keyCode` with `fireEvent.keyDown` for CDK list navigation. `pnpm validate` runs everything CI runs.

## Commits and pull requests

Target `main`. Commit subjects are short and imperative. A pull request states the problem, the change to the public contract and the
checks that ran.
