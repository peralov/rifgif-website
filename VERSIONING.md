# Website versioning

The public website has its own version, independent of RifGif Studio and the browser extension. The current website version is **0.10.0**, recorded in `package.json` and `package-lock.json`. The package is private and is not published to npm; its version tracks website releases.

## Version increments

While the website is below `1.0.0`:

- Increase the minor number for a new page, a substantial content update, or a new or significantly changed interactive demo.
- Increase the patch number for fixes and small visual, accessibility, or content corrections.
- Keep the major number at `0` until the first stable `1.0.0` website release.

After `1.0.0`, use semantic versioning: major for changes that break established routes or deployment expectations, minor for backward-compatible website features, and patch for fixes.

## Updating the version

Use npm so the package metadata and lockfile stay in sync:

```sh
npm version 0.10.1 --no-git-tag-version
```

Replace the example version with the next version chosen for the release. Include both `package.json` and `package-lock.json` in the release commit. Website release tags should use the `website-vX.Y.Z` format to distinguish them from tags in the Studio repository.

The version describes the public website only. Changes to the Studio or extension must be versioned in their own repositories.
