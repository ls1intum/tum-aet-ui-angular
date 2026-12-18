# Changelog

All notable changes to `@tumaet/ui-angular`. Before 1.0, incompatible changes increment the minor version.

## Unreleased

### Breaking changes

- Install matching `@ui-sdk/angular` and `@ui-sdk/core` peers. Add `data-tumaet` to a shared ancestor to theme SDK parts.
  The `ui-sdk` structural layer replaces `tumaet-ui-cdk`. Virtual Scroll Table renders a window of fixed-height rows with
  native scrolling. The package no longer requires Angular Aria or Angular CDK.
- Replace the component and directive imports for Accordion, Menu, Popover, Splitter, Tabs and Tooltip with
  `TumAetUiAccordionParts`, `TumAetUiMenuParts`, `TumAetUiPopoverParts`, `TumAetUiSplitterParts`, `TumAetUiTabsParts` and `TumAetUiTooltipParts` from the same entry points.
  SDK parts keep their `ui*` selectors. AET directives and slot markers keep `tumAetUi*`.
  Use string keys for tabs and a new storage key for splitter layouts.
- Built-in controls use inline SVG. Replace Font Awesome `icon` inputs with projected content in Button and mark the projected
  icon with `tumAetUiIcon` in Message, Empty State and Icon Field. Pass a template for Select's `optionIcon` and the
  confirmation request's `icon`. Applications can continue to use their own icon library.
- Table reads `field` as a literal property name. Replace Lodash paths with a typed `accessor`, such as
  `row => row.items[0]?.label`. Keep `field` as the sort key on sortable columns.
- Use Confirm Dialog for urgent decisions. Dialog no longer accepts a custom `role`. Confirmations focus Cancel first.
  Use `TumAetUiDialogParts` or `TumAetUiSelectParts` for direct composition.
- Place projected `#header` and `#footer` templates directly inside their Dialog. Consecutive confirmations
  wait for dismissal and focus Cancel for each new request.
- Provide an `ariaLabel` for Progress Bar. Fixed Select Button choices use radio semantics.
  Multi Select renders its summary in a button. Keep interactive elements outside that summary.
- Radio Button emits `selected` on click before the native change commits the form value. Read `$event.value`
  in that handler or use `ngModelChange` for committed changes. Canceled clicks leave the model unchanged.
- Autocomplete distinguishes objects without scalar keys by reference. For refreshed results, supply `itemToValue` unless each
  item has a unique scalar `value` or `id`. Selected items stay disabled after a refresh with matching keys.
  Autocomplete, Select, Multi Select and Select Button reject duplicate keys. The three select controls omit
  null and missing values.

### Forms and keyboard interaction

- Tab dismisses an open list in Select and Multi Select without accepting the highlight. In Select, typing on the closed trigger selects a match.
- Autocomplete infers its item type from suggestions, accepts `itemToValue` for stable keys and cancels pending searches
  on dismissal. Use the same item type when passing an Autocomplete instance to a method.
- Date Picker opens as a sheet on small touch screens. Use Alt+Down to open the picker and Tab to move
  from hours to minutes.
- Disabled calendars ignore pointer and keyboard selection. Choosing the current day again restores the last valid date and time after an invalid edit.
- Search, date and number inputs wait for text composition to finish. Input Number preserves
  pasted edits when a rounded display hides extra precision.
- Search Field clears the term on Escape before dismissing a dialog and hides Clear when disabled. Autocomplete
  keeps focus inside the field when a form reorders or removes the focused chip.
- Number and time fields respect canceled key events. Time fields leave modified arrow keys and Enter to the host.

### Tables and charts

- Use `TumAetUiTableColumn`, `TumAetUiTableCellContext` and `TumAetUiTableCellTemplate` for table definitions.
  The previous names `ColumnDef`, `CellRendererParams` and `CellTemplateRef` remain available as deprecated type aliases.
- Virtual tables retain the focused row during scrolling. Provide a stable `trackBy` when replacing records.
  Removing the focused row returns focus to the viewport. Tabbing within the visible rows no longer rebuilds the row list.
  Short scrolls reuse the buffered rows without recomputing their keys.
  Enable `recycleRows` to reuse offscreen views for fully data-bound rows. Leave it off for uncontrolled fields
  and components with local edits. Keep drafts in the data model if they must survive scrolling offscreen.
  Tables honor the initial sort direction on an unsorted column and preserve focused controls across keyed updates.
- Interactive line, bar and doughnut charts have one Tab stop per plot. Use arrows to move between categories and series,
  Home or End to reach a series boundary, and Enter or Space to select a mark. Hidden series and slices follow their labels when data moves.

### Appearance and motion

- Mark a leading Button icon with `tumAetUiIcon` to keep its label visible during loading. Loading buttons keep
  their original color at 80% opacity and use full opacity in forced colors. Icon-only buttons match text button heights.
  Filled actions have distinct hover and pressed colors in both themes.
- Select and Multi Select remove the gap above results. Select Button fills the selected segment.
  The paginator shows the page-size label when space permits and keeps the native selector.
- Tabs, Accordion and Panel animate selection and expansion with reduced-motion support. Menus prefer the
  leading edge below the trigger. Tooltips point at the trigger using the SDK anchor offset.
  Confirmation dialogs use a compact width capped at 28rem.
- Button Group supports mixed component and native buttons. Direct Select parts use the same typography as Select.
  Add `tumaet-ui-dialog-close` to an icon-only SDK close button for the circular style.
- Restored form selections render without a startup transition. Avatar shows initials while the portrait loads
  and when it fails.

### Documentation

- Storybook examples open in their initial state. The installation guide starts with a standalone Angular button.
- The composition guide shows how to share a context menu with a visible button, register shortcuts,
  group view settings and keep a long dialog usable on short screens.

## 0.4.1

### Fixes

- Pressing Escape in an open Select or Multi Select closes the list and returns focus to the control. The surrounding dialog
  stays open, so you keep any unsaved changes ([#6](https://github.com/ls1intum/tum-aet-ui-angular/pull/6)).
- Message content no longer gets clipped in Safari, including inside dialogs ([#10](https://github.com/ls1intum/tum-aet-ui-angular/pull/10)).

### Documentation

- [Storybook](https://ls1intum.github.io/tum-aet-ui-angular/) now includes Angular setup and design guides, interactive examples
  and copyable recipes tested against the packaged library ([#2](https://github.com/ls1intum/tum-aet-ui-angular/pull/2)).

## 0.4.0

The first release from this repository. The package moved from `packages/tum-aet-ui` in
[ls1intum/Artemis](https://github.com/ls1intum/Artemis) to its own repository, with its history; references such as
`ls1intum/Artemis#14808` in the history point to Artemis pull requests. The package name, the entry points and the stylesheet path
are unchanged. The component reference is now published at https://ls1intum.github.io/tum-aet-ui-angular/.

Breaking:

- Table layout: the `autoToolbarHeight` input is removed. The toolbar keeps a height of 40px (ls1intum/Artemis#14781).

Added:

- One entry point per component, for example `@tumaet/ui-angular/button`, so that a bundler that splits code per file loads only the
  components a route uses. The package root still exports everything (ls1intum/Artemis#14808).
- Date picker: a `size` input (ls1intum/Artemis#14781), and a button that sets the current date and time, hidden with `hideNow`
  (ls1intum/Artemis#14864).
- Paginator: `compactPageSize` (ls1intum/Artemis#14903).
- Radio button: a `checked` input (ls1intum/Artemis#14903).
- Select: `optionIcon` (ls1intum/Artemis#14903), `optionDisabled` and the `filterTextChange` output, so that an application can search
  on the server (ls1intum/Artemis#15044).
- Empty state: slots for actions and documentation links, an optional `title` and `showSeparator`; the table layout gets a slot for
  the actions of its empty state (ls1intum/Artemis#14890).
- Tabs: a tab list that scrolls when its tabs do not fit, and the inputs `size`, `selectedColor` and `surface`
  (ls1intum/Artemis#14266).
- Input number: buttons beside the field with `horizontalButtons`, named by `incrementLabel` and `decrementLabel`
  (ls1intum/Artemis#13466).
- Confirm dialog: a `details` template for formatted content below the message (ls1intum/Artemis#15044).

Fixed:

- Select: a form that updates on blur commits the selection before the filter resets (ls1intum/Artemis#15044).
- Splitter: a nested splitter shows the resize cursor of its own direction (ls1intum/Artemis#15044).
- Charts: an interactive bar or line chart exposes its data points as buttons inside a group; a chart without point buttons stays an
  image.
- Every component has class documentation and complete stories in the component reference.
