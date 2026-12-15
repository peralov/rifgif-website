# Website versioning

The current website version is **0.10.1**. <!-- x-release-please-version -->

The public website has its own version, independent of RifGif Studio and the browser extension. The package is private and its version tracks website releases.

## Version increments

Use Conventional Commit titles for changes merged to `main`.

| Commit | Version increment |
| --- | --- |
| `fix:` | Patch for fixes and small visual, accessibility, or content corrections |
| `feat:` | Minor for new pages, substantial content updates, or new or significantly changed demos |
| `feat!:`, `fix!:`, or a `BREAKING CHANGE:` footer | Minor below 1.0.0, major after 1.0.0 |

## Release workflow

Release Please opens or updates a release PR from commits on `main`. The PR updates `package.json`, `package-lock.json`, the release manifest, both version references in the docs, and `CHANGELOG.md`. Merging it creates a GitHub release and a `website-vX.Y.Z` tag. Website deployment is managed separately.

Use GitHub's **Allow GitHub Actions to create and approve pull requests** setting if the workflow uses the built-in token. To have release PRs trigger CI automatically, set the `RELEASE_PLEASE_TOKEN` Actions secret to a repository token with write access to contents, issues, and pull requests.
