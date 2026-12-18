# Changelog

All notable changes to `@tumaet/ui-angular`. Before 1.0, incompatible changes increment the minor version.

## Unreleased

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
