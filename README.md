# Threadloom
A lightweight, zoomable board editor with dated cards, curved arrows, local autosave, and JSON import/export, per-board palettes, and import of Obsidian Canvas text cards and arrows. The included example is fictional. No individual case files, evidence, private links, or credentials are bundled.

## Terms and content warnings
A versioned browser acknowledgement is required. Submitters choose a board warning (or explicitly none). Flagged board contents are withheld until a viewer acknowledges the warning. Warnings do not make prohibited submissions acceptable.

## Gallery
Anonymous visitors can work on drafts and submit a **copy** with explicit consent. Submissions are text-only and go into a private queue. The server filters common personal identifiers and links but rules cannot catch every case. Keep the human review queue enabled; never auto-publish. Moderators can approve, reject, and remove entries. Public browsing only returns approved boards. The gallery includes category filtering.

## Build and verify
`npm test` and `npm run build` require Node.js 22 or later; there are no package dependencies. The build produces a Worker at `dist/server/index.js` and D1 migrations at `dist/drizzle/`.

For publishing, bind a D1 database as `DB` and apply the migrations. Set the moderator's email as `MODERATOR_EMAIL` and a strong random secret as `RATE_KEY`. Never commit these values. The moderator route requires authenticated identity headers set by **ChatGPT Sites**. Do not trust these headers in direct-to-Worker deployments; use a trusted authentication boundary that strips incoming identity headers, or leave publishing off. Visitors must never be able to send trusted identity headers themselves.

Draft edits stay in the browser. Upload or embed of private videos is not part of the community gallery.

The heading uses [React Bits Gradient Text](https://www.reactbits.dev/text-animations/gradient-text), bundled locally with its license and reduced-motion behavior. The card editor itself does not use React.
