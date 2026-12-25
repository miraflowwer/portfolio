# Portfolio architecture

The portfolio runs in the browser. A single document owns navigation so moving between chapters preserves the scene, project filters and reading position. The source lives in `portfolio/src`. The visual direction remains in [the visual guide](../DESIGN.md).

## Boundaries

- Home owns role selection, the five lights and the lily pad navigation in `features/home`.
- Work owns the gallery, project records, case studies, recordings and interactive comparisons in `features/work`.
- About owns biography, tools and history in `features/about`. History links into Work through the project catalog.
- Contact owns drafts, credits, clipboard handling and email links in `features/contact`. Drafts stay in memory. The email app, Gmail and clipboard buttons all use the same text and subject.
- Résumé owns the PDF viewer, and its zoom in `features/resume`.
- `shared` owns the pond and its frog, navigation, playback, the media viewer, header, visual detail, common styles and motion helpers.

## Assembly and delivery

Run `node portfolio/build.mjs` from the workspace root with Node 22. The script assembles the styles, markup and classic scripts in the order defined by `portfolio/src/index.html`. They share a browser scope. About and Contact keep their state inside initializers. No runtime package installation or application server is required.

For Cloudflare Pages, name the project `ardeebuilds`, keep the repository root as the project root and use the same command to build. `wrangler.toml` holds the name and the output directory, `portfolio/pages`, and `.node-version` selects Node 22. Only the output directory is intended for upload. It contains the entry page, a `_headers` file and the assets the page refers to. Original photos, source films, reference drafts and workspace documents stay outside it.

The hosted page keeps its markup, styles and project data inline. Fonts, images, films, the résumé and the main script are separate files under `media`. Each name carries a content hash, so `_headers` lets browsers keep them for a year while the entry page is always checked again. The portable version embeds one copy of every asset, so a single file works offline. Both versions use the same fragment routes.

`portfolio/optimize-media.mjs` prepares the smaller copies: tool marks, the header frog, the pond, large photos and compact walkthroughs. Run it with Node after replacing one of its sources. It needs `cwebp` and `ffmpeg` on the local machine. Its output is stored in `portfolio/src`, so the builder and Cloudflare need it.

## Visual detail

`shared/boot.js` runs in the document head. It picks the first tier from an address parameter, a saved choice or the device, then requests the pond picture. `shared/quality.js` holds each tier's budget, the corner menu and the frame rate guard. Home, the chapter scenes and the film loader read that budget and redraw when it changes. Films, routes, copy and evidence stay the same on every tier.

Run `node portfolio/build.mjs --portable` to refresh both outputs after editing source. This replaces `portfolio/afterglow-rail-full.html`. Open that file directly for offline checks. See [implementation contracts](DESIGN.md) before changing the catalog or scene order.
