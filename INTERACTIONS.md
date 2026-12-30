# Threadloom interaction update

References: [Open UI agent guide](https://github.com/21ar/open-ui/blob/main/AI.md), [app guide](https://github.com/21ar/open-ui/blob/main/guides/apps/instagram-5721bbef/DESIGN.md). Reviewed the shot index, entry guides and decoded frames of:

- **1324942783** (post slide, 7.70s): the image changes in step with the pagination control. Threadloom uses native horizontal card scrolling, a named range scrubber and previous/next controls; a canceled scrub restores the committed card. All-cards view remains available.
- **1445887131** (heart-like, 5.97s): hearts grow, drift and disappear, and the action state stays selected. Threadloom confirms likes through the existing gallery API before displaying a palette-colored burst. Double tap only likes an unliked board; explicit Like can toggle it. No animation on failure or reduced motion.
- **1067221931** (menu expand/collapse, 2.22s): controls stay anchored while labels reveal/collapse. Threadloom keeps the primary editor tools available while collapsing the secondary tool group; it restores focus to the disclosure control if needed.

The examples informed interaction mechanics, not the visual assets, layout or timing constants. No reference media or branding is distributed. The reader intentionally follows existing card array order; the board editor, arrows, media, warnings, reports and saved data formats are unchanged.

## Verification

`npm test`, `npm run build`, `node --experimental-sqlite moderation-regression.mjs`, `node threadloom-ui-regression.mjs`, `node profile-portable-regression.mjs`, `node media-links-regression.mjs`. Build the GitHub Pages output as in `.github/workflows/pages.yml`, then run `node browser-media-regression.mjs` and `node browser-interactions-regression.mjs`. The new synthetic browser test uses a mocked gallery and tests narrow/wide layouts, keyboard/range selection, cancellation, reaction failure and success, repeat prevention, reduced motion and warning gates.
