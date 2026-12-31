# Threadloom
A lightweight, zoomable board editor with dated cards, curved arrows, local autosave, and JSON import/export, per-board palettes, and import of Obsidian Canvas text cards and arrows. The included example is fictional. No individual case files, evidence, private links, or credentials are bundled.

## Social workspace
The default community feed offers board trails, search, feed/grid browsing, local bookmarks, a profile/library, a private thought, and a focused board reader. Create opens the original zoomable editor. Saved board identifiers and private thoughts remain on the current device; they are not public posts or account-synced data. See [interaction implementation notes](INTERACTIONS.md).

## Terms and content warnings
A versioned browser acknowledgement is required. Submitters choose a board warning (or explicitly none). Flagged board contents are withheld until a viewer acknowledges the warning. Warnings do not make prohibited submissions acceptable.

## Sharing
No account is required to share a text-board link. The link includes an unverified display name and mandatory viewing warning. The GitHub Pages deployment does not store a public community feed or comments.

## Build and verify
`npm test` and `npm run build` require Node.js 22 or later; there are no package dependencies. The build produces a Worker at `dist/server/index.js` and D1 migrations at `dist/drizzle/`.

The frontend is entirely on GitHub Pages; no separate host is configured.

Draft edits stay in the browser. Upload or embed of private videos is not part of the community gallery.

The heading uses [React Bits Gradient Text](https://www.reactbits.dev/text-animations/gradient-text), bundled locally with its license and reduced-motion behavior. The card editor itself does not use React.

## Optional community gallery setup
[Deploy the data service to Cloudflare](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fy2kbeatzz-dot%2FThreadloom). The website remains on GitHub Pages. The Worker deploy script provisions D1 and creates the board/comment tables. No moderator password or other configured secret is required. Verify the Worker before setting its origin in config.js. Removal keys are generated per submission, kept locally by the author, and stored only as hashes in the database. Authors can export private recovery copies from My Boards. A display name is required for every board and comment; it does not establish a verified identity.

## Moderation and launch
The public site remains paused. The Worker defaults to PUBLIC_OPEN=false. Its report queue and moderator setup require an owner-only MODERATOR_KEY (at least 32 random characters); this key is not needed for visitors. Add individual revocable moderator keys from the moderator dashboard rather than sharing the owner key. Do not set PUBLIC_OPEN=true until reporting, queue access, removals, and revocation work and the owner authorizes reopening.

Before opening the gallery, run `node moderation-regression.mjs` with Node 22+ for local access-control and data-handling checks. This does not replace verifying the deployed Cloudflare service with synthetic data.
