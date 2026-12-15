# Releasing `@tumaet/ui-angular`

Releases are built, tested and staged by the [Release workflow](.github/workflows/release.yml). Nothing is published from a laptop.
Tags use the npm package identity, `@tumaet/ui-angular@<version>`.

## Versions

Before 1.0, an incompatible change to the API, the theme properties, the translation keys or a peer minimum increments the minor
version; a compatible fix or addition increments the patch version. After 1.0, a breaking change increments the major version.
Document migrations in `CHANGELOG.md` instead of adding compatibility aliases. Prereleases such as `0.5.0-rc.1` are supported; build
metadata (`+build`) is rejected because npm drops it.

## Publishing a version

1. Open a pull request that sets `version` in `package.json` (`npm version <version> --no-git-tag-version --ignore-scripts`) and moves
   the `Unreleased` entries of `CHANGELOG.md` into a section for that version. Merge it once CI is green.
2. Optionally check locally: `pnpm pack:check && pnpm test:consumer minimum && pnpm test:consumer latest`.
3. Tag the merge commit and push the tag:

    ```bash
    git tag -a '@tumaet/ui-angular@<version>' '<merge-commit>' -m '@tumaet/ui-angular@<version>'
    git push origin 'refs/tags/@tumaet/ui-angular@<version>'
    ```

4. Run the workflow on that tag with an explicit npm dist tag: `next` (the default, for prereleases and candidates), `latest` for a
   general release, or `alpha`, `beta`, `rc`. A prerelease cannot use `latest`.

    ```bash
    gh workflow run release.yml --ref '@tumaet/ui-angular@<version>' -f dist_tag=latest
    ```

    The workflow checks that the tag matches `package.json` and that its commit is on `main`, runs every check of CI, packs the tarball
    once, installs it into fresh Angular applications with the minimum and the latest supported peers, and then stages exactly that
    tarball on npm. For `latest` it leaves out `--tag`, so npm refuses to stage a version older than the current `latest`.

5. The `stage` job runs in the environment `npm-tum-aet-ui` and waits for a reviewer. It needs no checkout and runs no package code.
   After it succeeds, check the staged version, its files and its provenance commit on npm (`npm stage list @tumaet/ui-angular`), and
   approve it with 2FA on npmjs.com or with `npm stage approve <stage-id>`.
6. Create a GitHub release for the tag with the changelog section: `gh release create '@tumaet/ui-angular@<version>' --verify-tag`.
7. Update the consumers. In Artemis, Renovate opens the update pull request; it runs the full CI with E2E tests.

A branch run (`gh workflow run release.yml --ref main`) validates everything and skips the staging job. Use it after changing the
workflow.

## Recovery

Staging success does not mean that the package is public. Before retrying an interrupted run, check `npm stage list
@tumaet/ui-angular`; the upload may already have succeeded. Published versions are immutable: fix a bad release with a new version,
deprecate the affected one (`npm deprecate`), and restore the previous dist tag if necessary (`npm dist-tag add`). Do not move release
tags or overwrite versions.

## One-time setup

A package owner checks this setup before the first release from this repository. A successful branch run does not test npm
authorization.

- The package belongs to the `@tumaet` npm scope and is public. The people who approve releases have access to it with 2FA.
- In the package settings on npm, the trusted publisher is GitHub Actions with organization `ls1intum`, repository
  `tum-aet-ui-angular`, workflow `release.yml` and environment `npm-tum-aet-ui`, allowed to stage publish only. Publishing access
  requires two-factor authentication and disallows tokens. npm allows one trusted publisher per package, and its fields cannot be
  edited in place: remove the entry that points to `ls1intum/Artemis` and `release-tum-aet-ui.yml`, then add the new one. The fields
  are case-sensitive and must match GitHub exactly.
- The GitHub environment `npm-tum-aet-ui` requires reviewers and allows deployments only from tags matching `@tumaet/ui-angular@*`.
- A ruleset protects `main` (pull requests, the `All checks passed` check, no force pushes) and the release tags (no updates or
  deletions).

[Trusted publishing](https://docs.npmjs.com/trusted-publishers/) adds provenance for the public package and this repository.
[Staged publishing](https://docs.npmjs.com/staged-publishing/) needs npm 11.15 or newer, which the Node version in `.nvmrc` ships.
