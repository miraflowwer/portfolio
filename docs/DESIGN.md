# Implementation contracts

Paths below are relative to `portfolio/src`.

## Composition

`index.html` expands `{{include path}}` in document order, including nested ones. `{{asset path}}` becomes a data URL in the portable edition and a hashed file in the hosted one. Wrap edition-specific content in `{{#hosted}}` and `{{/hosted}}`, or `{{#portable}}` and `{{/portable}}`. The builder generates the project links, case containers and script data at `{{links}}`, `{{cases}}` and `{{data}}`. Keep includes on their own lines. Keep trusted HTML in templates. Project list text is escaped, slugs are restricted to lowercase letters, numbers and hyphens, and inline JSON escapes opening angle brackets.

`media.json` maps stable keys to asset paths. Only add material cleared for public viewing. Hosted URLs follow `media/<name>-<hash>.<extension>`. The builder reads image dimensions from each file and passes them to the page as `mediaSizes`. The portable film loader creates one object URL per key. The hosted loader returns the URL directly. The builder checks script syntax, references and the 25 MiB Pages limit per file. It removes its own outdated hashed files. Any other unexpected entry stops the build, so inspect and move that file before rebuilding.

`variants.json` is written by `optimize-media.mjs`. It records the hash of each source beside its smaller copies. The build stops when a source has changed since its copies were made. The viewer always loads the original file.

## Work and history

`features/work/projects.json` is ordered. Each entry provides slug, title, numeric filter category (`cat`), cover key, hook, role, tag, listResult, outcome, repo and parts. The optional demo field accepts either a repository path on the existing Pages host or a full `https://` URL. Each part contains heading, copy, media key and caption. Keep the first caption suitable for the cover.

Each project owns `#work/<slug>` and `case-<slug>`. Its `reel` names a film key such as `film0`, paired with the still `frame0`, so order never affects playback. The second part uses the recording when its key matches `reel`. That recording also loops as the project’s opening visual; without one, the opening shows the cover picture. Check the detail comparison and recording dimensions when replacing or reordering a project. The `dengue-seir-qc` entry preserves its slug while displaying Kulambo's live screenshots and holdout comparison. Review inbound links before retiring a slug.

`features/about/history.json` holds experience and events. Each row contains logo key, title, role, date, description, optional visual key (null when absent), caption and optional zero-based Work index. The experience length determines the offset for the events tab. Recheck linked rows after a reorder. Tool groups live in `features/about/about.html`.

## Visual detail

| | Max | High | Low |
|---|---|---|---|
| Scene frame rate, mouse | 60 | 60 | 30 |
| Scene frame rate, touch | 30 | 30 | 30 |
| Largest scene scale | 2 | 1.5 | 1 |
| Largest scene canvas | 3.2 MP | 1.6 MP | 0.6 MP |
| Petals | 18 | 12 | 6 |
| About lotus and willow | sways | sways | still |

- `?detail=max|high|low|auto` applies to one load. The menu saves its choice in `localStorage` as `folio-detail`.
- Auto starts on High or Low. A desktop with a strong graphics chip moves to Max once the chip is known. A chip drawn in software gets Low with the scene still.
- Auto lowers the tier after two slow stretches of 1.2 seconds, or one very slow one. Below Low it stops the motion. It ignores startup and page changes, and never climbs back during a visit. A manual choice is never lowered.
- Save-Data selects Low and starts walkthroughs only by hand.
- One WebGL canvas draws the picture, clouds, hour and water together, and moves to the page on screen. The page it leaves keeps a copy of its last frame until the change ends. With reduced motion it draws a still frame.
- Without WebGL, or after a lost context, the layers in `shared/pond.css` show the same picture. Both read the hour from the same custom properties, so compare the two after changing a color.
- Page changes open as a circle. Touch screens and Low get a fade with a ring of light, which needs no repainting.

## Screen shapes

- Screens up to 5:6 use the upright pond picture and its composition at any width. Wider shapes use the landscape one. `UPRIGHT` in `shared/dom.js` matches the CSS condition.
- Phone rules apply up to 760 px, and to shapes narrower than 11:20 at any width. The second case is a phone page laid out at desktop width and shrunk by the browser, so its root type size grows with the width. `PHONE` in `shared/dom.js` matches it.
- `--view` is the visible height. On a Mac, Safari can count the area under its toolbar in `100dvh`, so `shared/dom.js` measures a fixed layer. Use `--view`, or `--screen` for heights that must ignore a phone's address bar.
- The shore never rises far enough to show the bottom edge of the picture.
- A project may set `"film": "narrated"`. Its film then opens the page whatever the second part shows, and waits on its poster until a press starts it with sound.

## Runtime checks

- `shared/quality.js` switches tiers in place. Check that the menu moves nothing, that Escape closes it before a project or draft, and that the control stays clear of the closing links.

- `shared/navigation.js` resolves fragments, saves visit state and restores filtered lists. Check direct case entry, Back and Forward, and rapid chapter changes.
- `shared/motion.js` pairs role order with five lights. Verify both directions around night, reduced motion and opening on a narrow screen.
- `shared/films.js` reconciles visibility, chapter and motion settings. One clip plays at a time, the one most in view. Check that inactive clips stop and the viewer returns the same recording to its holder.
- Contact is one screen high. The letter is always open, and changing its topic keeps the text. An empty letter is refused with a note beside the field. The page only grows, and scrolls, when enlarged text or a very short window would otherwise hide a control. Check encoded links and the credits dialog without sending anything.

## Pond and frog

Every page frames one painting: `pond.webp`, or `pond-tall.webp` up to 760 px wide. The painting script, kept with the original artwork outside this repository, composes both and prints where the four navigation pads sit. Copy those numbers to `--x --y --w --h` in `features/home/scene.css` and `shared/pond.css`. The matching `-water.webp` maps tell the shader where water may move. The far shore is 44% down both pictures. A page sets `--shore`, the height of that line on the page, and optionally `--pw` and `--px`. `shared/pond.js` fills each `.vista[data-pond]` with the back plate and adds a `.front` plate with the same geometry above the title, so the pads and the frog stay on the picture. `shared/frog.js` moves the frog, sends a ripple when it lands and records where the next page's opening starts. Home's four pads in `home.html` are links: the frog leaps to the one chosen, then the page opens. A role change also moves it one pad along. Every other page has one perch, and the frog leaps in when the page opens. Reduced motion places the frog without a leap.

## Résumé viewer

`#resume` lives in `features/resume` and shows the PDF itself. `page.svg` is the drawn page. `page.html` holds invisible text for searching and screen readers, plus the links found on the page. Both are generated: after replacing the PDF in `shared/assets`, update its name in `resume.html` and `index.html`, then run `node portfolio/render-resume.mjs`. `python3 portfolio/make-resume.py` writes the PDF with ReportLab, names it by its content hash and updates both references. It needs Poppler and expects one page. The page is locked to one screen. `resume.js` fits the sheet, then moves it inside `.sheet-frame` for buttons, click, pinch, drag and keys. It zooms from 100% to 500%.
