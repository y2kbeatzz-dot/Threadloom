# Threadloom
A lightweight, zoomable board editor with dated cards, curved arrows, local autosave, and JSON import/export, per-board palettes, and import of Obsidian Canvas text cards and arrows. The included example is fictional. No individual case files, evidence, private links, or credentials are bundled.

## Terms and content warnings
A versioned browser acknowledgement is required. Submitters choose a board warning (or explicitly none). Flagged board contents are withheld until a viewer acknowledges the warning. Warnings do not make prohibited submissions acceptable.

## Gallery
Anyone can publish a text board without an account when the API is connected. Inputs are checked for common private identifiers and links. Each community board opens behind a warning even when no author warning was selected. Comments also post immediately after checks. Moderation removal remains available; there is no prepublication queue.

## Deploy the public gallery
[Deploy the gallery backend to Cloudflare](https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Fy2kbeatzz-dot%2FThreadloom). Choose the free plan. Keep your Pages URL as the frontend, and do not paste secrets into GitHub or chat.

## Build and verify
`npm test` and `npm run build` require Node.js 22 or later; there are no package dependencies. The build produces a Worker at `dist/server/index.js` and D1 migrations at `dist/drizzle/`.

GitHub Pages hosts the frontend. The gallery runs separately on a Cloudflare Worker. The deploy script provisions D1 and applies schema.sql. Set a random MODERATOR_KEY (at least 32 characters) as a Cloudflare secret, and set the verified Worker URL in config.js. An optional separately managed RATE_KEY can be supplied. The gallery does not open automatically without these settings. The moderation endpoint is POST /api/moderation/remove (Bearer MODERATOR_KEY, JSON body with board id).

Draft edits stay in the browser. Upload or embed of private videos is not part of the community gallery.

The heading uses [React Bits Gradient Text](https://www.reactbits.dev/text-animations/gradient-text), bundled locally with its license and reduced-motion behavior. The card editor itself does not use React.
