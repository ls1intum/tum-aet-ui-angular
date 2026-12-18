# TUM AET UI

Angular components and precompiled styles from the [Applied Education Technologies (AET)
research group at the Technical University of Munich](https://aet.cit.tum.de/). The library is
published as [`@tumaet/ui-angular`](https://www.npmjs.com/package/@tumaet/ui-angular). See the
[Storybook](https://ls1intum.github.io/tum-aet-ui-angular/?path=/docs/introduction--docs) for interactive examples,
[choosing a control](https://ls1intum.github.io/tum-aet-ui-angular/?path=/docs/foundations--choosing-controls) and
[keyboard interaction](https://ls1intum.github.io/tum-aet-ui-angular/?path=/docs/foundations--accessible-interaction).
It follows development on `main`. Check the [release notes](https://github.com/ls1intum/tum-aet-ui-angular/releases) for your installed version.

## Getting started

Install the package in your Angular application.

```sh
npm install @tumaet/ui-angular
```

Run `npm ls @tumaet/ui-angular @ui-sdk/angular @ui-sdk/core` to check the installed versions.
For releases that use UI SDK, keep one copy each of `@ui-sdk/angular` and `@ui-sdk/core` at the versions the package specifies.
Components share these packages to coordinate focus and popup dismissal.

Upgrading from 0.4.x? The [changelog](https://github.com/ls1intum/tum-aet-ui-angular/blob/main/CHANGELOG.md)
lists the imports and templates that change when you move to SDK parts.

Use the Angular CLI or another build that runs Angular's linker. Zone.js is not required.
Server-side rendering is not supported.

In `angular.json`, append the package stylesheet to `projects.<app>.architect.build.options.styles`.
Keep your application's existing styles.

```json
{
    "styles": ["src/styles.css", "@tumaet/ui-angular/styles.css"]
}
```

Set `<body data-tumaet>` in `src/index.html` to apply the AET theme to SDK parts, including dialogs.
The stylesheet includes the SDK structural layer. Built-in controls need no Tailwind setup or icon registration.

Put global transitions in the `base` layer. An unlayered rule such as `* { transition: background 0.2s }` overrides
the opening and closing motion of SDK parts. If your application needs that rule, exclude
`:where([data-tumaet] [data-slot])` from its selector.

For a minimal standalone application, use this `src/main.ts` with `<app-root></app-root>` in
`src/index.html`:

```ts
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { TumAetUiButtonComponent } from '@tumaet/ui-angular/button';
import { TumAetUiDialogComponent } from '@tumaet/ui-angular/dialog';

@Component({
    selector: 'app-root',
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [TumAetUiButtonComponent, TumAetUiDialogComponent],
    template: `
        <tumaet-ui-button (clicked)="dialogOpen.set(true)">Open dialog</tumaet-ui-button>
        <tumaet-ui-dialog header="Welcome" [(visible)]="dialogOpen">
            <p>Your first TUM AET UI dialog.</p>
        </tumaet-ui-dialog>
    `,
})
class App {
    readonly dialogOpen = signal(false);
}

void bootstrapApplication(App);
```

In an existing application, add the components to the consuming component's `imports` instead of
replacing its bootstrap. Import each component from its own entry point (`@tumaet/ui-angular/<component>`, named after the
component directory): a bundler that splits code per file, such as esbuild in the Angular build, then loads only the components
that a route uses. The package root `@tumaet/ui-angular` exports every component, for applications that import a few of them or
do not split their code. Paths below an entry point are not supported. See the
[component reference](https://ls1intum.github.io/tum-aet-ui-angular/) for forms, tables, charts, and keyboard interactions.

## Choose an import

| What you need                   | Angular import            | Template                                              |
| ------------------------------- | ------------------------- | ----------------------------------------------------- |
| A ready-made control            | `TumAetUiSelectComponent` | `<tumaet-ui-select>`                                  |
| A directive on your own element | `TumAetUiButtonDirective` | `<button tumAetUiButton>`                             |
| Control over the markup         | `TumAetUiSelectParts`     | `<ng-container uiSelect>`, `<button uiSelectTrigger>` |

Import each symbol from its component entry point, such as `@tumaet/ui-angular/select`.
Each `Parts` export groups the SDK declarations used by the examples. They keep the
[UI SDK selectors and bindings](https://ui-sdk.dev/docs/angular/parts-and-composition).
Use the [composition guide](https://ls1intum.github.io/tum-aet-ui-angular/?path=/docs/introduction--composition) to choose between the two Select APIs.

### Compose a splitter

Add `TumAetUiSplitterParts` from `@tumaet/ui-angular/splitter` to your component's `imports`.
Give the handle a name that identifies the panes it resizes.

```html
<div uiResizable [step]="2" (layoutCommit)="saveSizes($event.value)">
    <section uiResizablePanel [defaultSize]="65" [minSize]="20">Document</section>
    <div uiResizableHandle aria-label="Resize document and notes"></div>
    <section uiResizablePanel [minSize]="15">Notes</section>
</div>
```

Use `orientation="vertical"` to stack the panes. For live updates, bind `[(layout)]`.
For automatic persistence, set `autoSaveId` and give each panel a stable ID. Use a fresh storage key when migrating from `stateKey`.
Set `collapsible` and `collapsedSize` on a panel, and `--tumaet-ui-splitter-divider-size` on the group to change the handle width.

## Cascade layers

All styles of the package are in cascade layers, also the styles of the components:

| Layer             | Content                                                |
| ----------------- | ------------------------------------------------------ |
| `ui-sdk`          | Structural styles for SDK parts                        |
| `tumaet-ui-theme` | Default values of the semantic custom properties       |
| `tumaet-ui`       | Components, their utility classes and the shared rules |

A normal declaration outside a layer overrides every normal layered one, whatever the specificity of its selector. Global styles
of the host that are not in a layer therefore override the components. That is intended for deliberate overrides,
but an element reset such as `button { padding: 0 }` or `* { margin: 0 }` would strip the components. Put resets
and element defaults into a layer and declare it before the layers of the package:

```css
@layer ui-sdk, reset, tumaet-ui-theme, tumaet-ui, utilities;

@layer reset {
    button {
        padding: 0;
    }
}
```

A host that uses Tailwind CSS lists `tumaet-ui` before its `utilities` layer, as above. A utility class of the host
on a component then overrides the component without the important modifier, for example
`<button tumAetUiButton class="p-0">`. Tailwind's preflight is already in the layer `base`; declare `base` before
`tumaet-ui`.

A few components set a style inline, which no stylesheet rule overrides without the important modifier:
`tumaet-ui-table-layout` sets its maximum height from the free viewport height unless it fills its parent.

## Host theme integration

Theme defaults use a low-priority cascade layer. Set `data-theme="dark"` on `<html>` to activate
dark mode, or remove it to return to light mode. The theme sets the matching CSS `color-scheme`
and a system font stack.

Override semantic custom properties in an unlayered stylesheet on the document element so
components and overlays inherit them. Unlayered declarations take precedence over the package's
layered defaults. Supply light and dark values when overriding colors.

Foundations:

- spacing: `--tumaet-ui-spacing`;
- type: `--tumaet-ui-font-family`, `--tumaet-ui-font-size-{xs,sm,base,lg,xl}`, and the
  corresponding `--tumaet-ui-line-height-*` properties;
- shape: `--tumaet-ui-radius-{sm,md,xl,2xl}`;
- elevation: `--tumaet-ui-shadow-{xs,sm,md,lg,xl}`;
- focus: `--tumaet-ui-focus-color`;
- resizable panel divider: `--tumaet-ui-splitter-divider-size` (defaults to `6px`);
- color and opacity changes use `--tumaet-ui-state-duration` (120ms). Panels and indicators use
  `--tumaet-ui-panel-enter-duration` (180ms). Both respect reduced motion;
- progress bar: `--tumaet-ui-progress-bar-transition-duration` (defaults to `1s`);
- accordion panel: `--tumaet-ui-accordion-header-padding`, `--tumaet-ui-accordion-content-padding`,
  `--tumaet-ui-accordion-icon-size`, and `--tumaet-ui-accordion-icon-color`;
- menu group label: `--tumaet-ui-menu-group-label-padding` and
  `--tumaet-ui-menu-group-label-font-size`.

Colors:

- brand: `--tumaet-ui-primary-color`, `--tumaet-ui-primary-contrast-color`,
  `--tumaet-ui-accent-color`;
- text: `--tumaet-ui-text-color`, `--tumaet-ui-text-hover-color`, `--tumaet-ui-muted-color`,
  `--tumaet-ui-disabled-color`;
- backgrounds: `--tumaet-ui-content-background`, `--tumaet-ui-control-background`,
  `--tumaet-ui-overlay-background`, `--tumaet-ui-hover-background`, `--tumaet-ui-disabled-background`;
- borders: `--tumaet-ui-border-color`, `--tumaet-ui-control-border-color`,
  `--tumaet-ui-control-border-hover-color`;
- selection: `--tumaet-ui-highlight-color`, `--tumaet-ui-highlight-background`,
  `--tumaet-ui-highlight-focus-background`;
- states: `--tumaet-ui-state-{danger,success,warning,info}` and each corresponding
  `--tumaet-ui-state-*-contrast` and `--tumaet-ui-state-*-foreground`;
- button-only palette: `--tumaet-ui-button-{primary,secondary,success,info,warn,danger,contrast}-background`,
  `-contrast`, and `-foreground`, plus `--tumaet-ui-button-secondary-border`,
  `--tumaet-ui-button-focus-color`, `--tumaet-ui-button-hover-overlay` and
  `--tumaet-ui-button-active-overlay`. Solid buttons except secondary use
  `--tumaet-ui-button-filled-hover-overlay` and `--tumaet-ui-button-filled-active-overlay`.
  These tokens can be overridden independently of status messages and tags;
- specialized roles: `--tumaet-ui-contrast-background`, `--tumaet-ui-contrast-color`,
  `--tumaet-ui-table-striped-background`, `--tumaet-ui-table-header-background`,
  `--tumaet-ui-table-header-hover-background`, `--tumaet-ui-tooltip-background`,
  `--tumaet-ui-tooltip-color`.

To recolor a single component that draws in the primary color, such as the progress bar or the
progress spinner, set `--tumaet-ui-primary-color` on that component's element instead of adding a
component token.

Primary is the brand fill; accent is the brand foreground for content and controls. Each state
token is a fill or border, its `-contrast` token is text on that fill, and its `-foreground` token
is text on content or a tinted state surface. Maintain readable contrast in both themes and keep
focus indicators distinguishable from adjacent surfaces.

Solid primary buttons use their own background/contrast pair so that a host brand override cannot
silently make their text unreadable. Override `--tumaet-ui-button-primary-background` and
`--tumaet-ui-button-primary-contrast` together to customize that pair; changing
`--tumaet-ui-primary-color` alone does not recolor primary buttons. Use
`--tumaet-ui-button-primary-foreground` for outlined/text buttons. Define and check these overrides
in both themes.

Responsive thresholds are fixed at 40rem, 48rem, 64rem, 80rem, and 96rem; host Tailwind
configuration does not change them.

Apply host-owned layout classes with the native `class` attribute on a package component. These
classes style the host element. Use component inputs and theme tokens to customize its contents.

## Icons

Built-in marks use inline SVG and inherit the control's color. No icon library is required.
Project your own SVG or icon component into a button. Give an icon-only button an accessible name with `ariaLabel`.
Mark a leading icon with `tumAetUiIcon` to replace it with a spinner while the label stays visible.

```html
<tumaet-ui-button>
    <svg tumAetUiIcon aria-hidden="true" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M12 3v18M3 12h18" />
    </svg>
    Add exercise
</tumaet-ui-button>
```

In Message, Empty State and Icon Field, place `tumAetUiIcon` on the projected element to put it in the decorative slot.
Select accepts an `optionIcon` template whose implicit context is the original option. The confirmation service
accepts an `icon` template on the request. Keep labels and interactive controls outside these decorative slots.

## Tables

Use `field` for a literal property name. Read nested values with an accessor, for example
`{ field: 'owner.name', accessor: row => row.owner?.name, sort: true }`. The table sends the field unchanged to the sort handler.

Use Virtual Scroll Table for long lists with a fixed row height. Set `itemSize` in pixels, including borders and padding.
Use a regular table with pagination for wrapping content or when every row needs to be searchable with the browser's Find command.

Give `trackBy` a stable, unique key when refreshing data so focus follows the same record.
For rows made of bound values and actions, add `recycleRows` to reuse offscreen views while scrolling.
Leave it off for uncontrolled fields or child components that store local edits. In either mode, store drafts by record
key outside the row if they must survive scrolling out of view.

## Translations

Package-owned text defaults to English. To connect an application's translation service,
implement `TumAetUiTranslator` and register `provideTumAetUiTranslator(YourTranslator)` in the
application's providers.

The adapter replaces the default translator. Its `translate(key, params)` method must resolve
package `tumAetUi.*` keys, application-owned keys passed to components, and supplied interpolation
parameters. Optional `translationChanges` and `locale` signals update translated text and
locale-sensitive formatting.

## Releases and support

Releases use `@tumaet/ui-angular@<version>` tags. Check [GitHub Releases](https://github.com/ls1intum/tum-aet-ui-angular/releases)
for version-specific changes and migrations. Before 1.0, incompatible changes increment the minor
version; compatible changes increment the patch version.

[Report an issue](https://github.com/ls1intum/tum-aet-ui-angular/issues) with the package and Angular versions,
expected behavior, and a minimal reproduction.

## Contributing

See [CONTRIBUTING.md](https://github.com/ls1intum/tum-aet-ui-angular/blob/main/CONTRIBUTING.md) for how to change the
package and run its checks, and [RELEASING.md](https://github.com/ls1intum/tum-aet-ui-angular/blob/main/RELEASING.md) for
releases.

## License

[MIT](https://github.com/ls1intum/tum-aet-ui-angular/blob/main/LICENSE).
