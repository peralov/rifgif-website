# RifGif Website

This repository contains the public Home, Features, and About pages. The Features demos reuse selected Vue components and rendering code from the RifGif application source, so a matching application checkout is required when developing or building the site.

## Local setup

Keep the repositories side by side:

```text
~/Projects/rifgif/
~/Projects/rifgif-website/
```

Install dependencies in both repositories, then start the site:

```sh
cd ~/Projects/rifgif && npm ci
cd ~/Projects/rifgif-website && npm ci
npm run dev
```

The website uses the sibling app path `../rifgif` for its source and type configuration. The development Studio link defaults to `http://localhost:8000/studio/`; set `VITE_WEBSITE_STUDIO_URL` to change it.

`VITE_WEBSITE_STUDIO_URL` is embedded in the site. Use a public URL without credentials. Keep private files outside `public/`.

## Build and checks

- `npm run typecheck` checks the website and the shared application types it imports.
- `npm run build` creates the static website in `dist/`.
- `npm run preview` serves the built site on port 4175.
- `npm test` runs the website browser checks. Install their browser with `npx playwright install chromium`.
- `npm run smoke` checks website and application routing together with Docker. Build the application first and set `RIFGIF_APP_ROOT` if needed.

The GitHub Actions workflow checks out the application repository alongside this one. If that repository is private, configure `RIFGIF_APP_READ_TOKEN` as a read-only repository secret. Set the `RIFGIF_APP_REF` Actions variable to a commit SHA to pin the app source used by CI; otherwise it builds against the app repository's default branch.

## Deploy over SSH

Copy [`.env.example`](.env.example) to `.env` in this checkout and set `RIFGIF_DEPLOY_IP` to the server's IPv4 address. Set `RIFGIF_DEPLOY_DOMAIN` only if the HTTPS hostname differs from `rifgif.com`. Exported values take precedence.

- `npm run deploy:website` deploys the website and reuses media from the active release.
- `npm run deploy:website:with-media` also uploads the media.

Deployment uses SSH as `root` with your local SSH configuration and agent. The server needs an active release at `/srv/rifgif/website/current` and the matching Nginx routes. The build still uses the sibling RifGif checkout described above. Failed verification restores the previous Website release.

## Versioning

The current website version is `0.10.1`. <!-- x-release-please-version -->

See [VERSIONING.md](VERSIONING.md) for the website release process.
