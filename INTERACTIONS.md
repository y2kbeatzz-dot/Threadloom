# Threadloom interaction update

References: [Open UI agent guide](https://github.com/21ar/open-ui/blob/main/AI.md), [app guide](https://github.com/21ar/open-ui/blob/main/guides/apps/instagram-5721bbef/DESIGN.md). Reviewed the shot index, entry guides and decoded frames of:

- **1324942783** (post slide, 7.70s): the image changes in step with the pagination control. Threadloom uses native horizontal card scrolling, a named range scrubber and previous/next controls; a canceled scrub restores the committed card. All-cards view remains available.
- **1445887131** (heart-like, 5.97s): hearts grow, drift and disappear, and the action state stays selected. Threadloom confirms likes through the existing gallery API before displaying a palette-colored burst. Double tap only likes an unliked board; explicit Like can toggle it. No animation on failure or reduced motion.
- **1067221931** (menu expand/collapse, 2.22s): controls stay anchored while labels reveal/collapse. Threadloom keeps the primary editor tools available while collapsing the secondary tool group; it restores focus to the disclosure control if needed.

The examples informed interaction mechanics, not the visual assets, layout or timing constants. No reference media or branding is distributed. The reader intentionally follows existing card array order; the board editor, arrows, media, warnings, reports and saved data formats are unchanged.

## Verification

`npm test`, `npm run build`, `node --experimental-sqlite moderation-regression.mjs`, `node threadloom-ui-regression.mjs`, `node profile-portable-regression.mjs`, `node media-links-regression.mjs`. Build the GitHub Pages output as in `.github/workflows/pages.yml`, then run `node browser-media-regression.mjs` and `node browser-interactions-regression.mjs`. The new synthetic browser test uses a mocked gallery and tests narrow/wide layouts, keyboard/range selection, cancellation, reaction failure and success, repeat prevention, reduced motion and warning gates.

## Social shell redesign

For the expanded redesign, the same reference workflow was repeated against the complete Instagram entry list: all 21 recordings were sampled, with their entry guides and the motion index consulted. Threadloom uses its own visual language (midnight surfaces, lavender/mint accents, connected-node board covers, text labels and distinct navigation); the recordings, logos, and artwork are not included.

| Reference IDs | Adaptation |
| --- | --- |
| 1324942783, 1879125417, 1737610889, 1624482375 | Swipeable board-card reading, segmented progress, feed/grid switching, focused reader, expandable comment sheet with a drag handle that preserves drafts. |
| 1445887131, 1117357274, 1286017638, 1332260464 | Confirmed reactions, hold-to-open quick actions on safe covers and reader cards, explicit keyboard-accessible action menus, pointer cancellation, pressed states. |
| 1067221931, 1856153517, 1862182173, 1764712813 | Collapsible editor tools, contextual reader controls, feed tour/onboarding help, profile setup feedback. |
| 1155571812, 1413266192 | Flippable personal profile card, local private thought composer and preview, save feedback. |
| 1869282603, 1825805006, 1935681941, 1091053095, 4642041935 | Restrained motion and confirmation feedback, original cover/caption hierarchy, reduced-motion alternative; no fake achievements, imported motion assets, or animated lyrics. |
| 1892277718, 1639356618 | Reviewed but not reproduced: Threadloom has no location-based reels or story music shuffle. |

The community feed becomes the default route, with separate Explore, Saved, Profile, and Create destinations. Board covers never request or expose gated card content. Bookmarks store board identifiers only, and private thoughts stay in local storage. Real public actions continue to use the existing community service; the redesign does not introduce accounts, DMs, expiring stories, live video, or a new backend.

### Expanded verification

Run `node browser-social-regression.mjs` against the built Pages output. It covers 390px and 1280px viewports, navigation, search/grid, saving, long press, warning gates (including public deep links), local thoughts, segmented/focused reading, comments with preserved drafts during sheet resizing, profile editing/flipping, and the editor. Its synthetic API fixture does not write to the production community. The Pages workflow runs all three browser regression scripts before publishing.

## Restored controls and icon pass

The social design now keeps the original labelled editor controls visible on desktop and mobile. The React Bits Dock and animated navigation are available in the optional workspace shortcuts disclosure, with reduced-motion alternatives. Board palettes apply to both the normal and focused reader. The ordinary board viewing notice is distinct from an explicitly sensitive warning; only titles already present in public gallery metadata are used. If the service masks a title, the cover uses its public category instead. All warned board contents still require acknowledgement before loading. Comments are again visible inline, with the expandable sheet available as an additional view. Focus mode exposes the original like, repost, save and share controls. Reactions show an honest retry state if the service is unavailable.

The line icons come from the existing MIT-licensed Hugeicons Core Free Icons dependency, bundled locally in `ui-icons.js`; the Pages output includes its license. Icons are decorative for labelled buttons; icon-only buttons have accessible names. Regression coverage includes standard and sensitive warning gates, public title visibility, focus reposting, themed editor controls, animated dock visibility, and SVG icons at both phone and desktop widths.
