# UI Design rules

How the game looks and reads on screen. Recognition notes are in `Recognition.md`; the smooth-overlay performance rule is in `CLAUDE.md`.

## UI text rules
- No "·" (middle dot) or similar separators to cram two things into one label. One label says one thing.
- No extra explanatory tag-alongs next to a value (e.g. "total damage · it never fights back"). If an explanation is needed, put it in a note or the guide, not inline.
- Keep on-screen text short.
- **Cramped numbers ("40%", "100 / 300 +40" touching): the cartoon theme's text outline.** `themes/cartoon.css` gives game text (`.fighter-name`, `.status-strip`, `.stage-overlay`) a 4px `-webkit-text-stroke` painted behind the fill. Each glyph grows ~2px per side and swallows the normal gaps, so symbols and numbers next to each other look glued. Fixed (Nov 22, 2026) with extra `letter-spacing` / `word-spacing` on those classes, and no stroke on `.tag` (too small for it). When adding new outlined text: add it to that spacing rule, put separate values in their own element with a margin (not a bare space), and check it at real size in the cartoon theme.

## Game look, not website look (Nov 25, 2026)
- **No pills.** No fully rounded (999px) buttons, tags, chips or banners. Buttons are chunky rectangles (small corner radius, thick ink outline, deep bottom edge) like a game's, not a web app's. Health and timer tubes are bars, not buttons, and can stay round.
- **No small uppercase letter-spaced labels** (the "BASICS" / "GENTLE" / "CONTROLS" style: tiny bold text-transform: uppercase with wide letter-spacing). It reads as a website. Use normal case in the title font or the body font instead.
- Buttons in the same row are the same size and shape; one big primary action, never a mix of odd widths.
- Show, don't explain: use the game's own visuals (signs, drawings, icons, rings, power chips) with a short caption, not a paragraph. Every number needs its meaning next to it ("Parry window: 0.26 s for a light"), never a bare "Light 260 ms".
- Spell drawings are always in their element's color.
- **Never clip letters.** Text that can be cut off (ellipsis, `overflow: hidden`, fixed height) needs line-height 1.2 or more, so descenders (g, y, p) aren't cut. This keeps happening with the title font at line-height 1; check names with "g" (Training dummy).
- Codes and inputs use the normal font with no extra letter-spacing.
- Cards and tiles are square-cornered, like the rest of the site.
- No page-flip or other effects that hide the content while it changes; a quick fade or slide is enough.

## Mobile check (every UI change)
- Any UI change must also be checked at phone size (375x812 portrait, and a short landscape) before it's done. Phones are held at arm's length and half the screen is the camera.
- Text that matters in a fight (HP, charges, %, timers) stays readable at arm's length, also for low vision (the charge word is 17px with a thick outline).
- Tap targets at least 44px tall on touch screens.
- Nothing covers anything else, ever: not the drawings, not the HUD, not the buttons. Check 2v2 cards too.
- Portrait: spells fly top to bottom. Drawings with an "up" stay upright (`.upright` in effects.tsx); Execute is the exception and turns to aim at its target. 2v2 spells fly caster to target (`data-fid`).

## Clean HUD rules (updated Nov 26, 2026)
Based on Nielsen's heuristics (consistency, minimalist design), Apple HIG (44pt touch targets) and game-HUD
practice (one glanceable indicator per state, at the edges, nothing over the play area).
- **Nothing appearing ever moves the HUD** (Dec 4): status icons, power chips, charge words, Slowing, floats. Every HUD row has a fixed height and fixed slots; something new fills its slot, it never pushes another element. Check by measuring the rows before and after an icon shows.
- **Only what's truly needed, and nothing ever covers anything** (no info hidden behind "+N" either).
- **Each fighter's frame (compact since Nov 28):** the name (small) on its own row; under it a short health bar
  (about 40% of the frame), glowing in the charged color, with the charge as a word at its right end (the part
  that empties first); "HP 63" right beside the bar; then status icons (a mark shows with the letters that react
  with it) and pips below full (a letter and dots; on a foe only empty elements) in the room
  left over on that row, wrapping only if they run out of room. The bar's side is a setting (Health bar: Left or
  Right). The bar is half the frame's width, so it matches a 2v2 foe card's bar. 2v2 foe cards keep their
  full-width bar (too narrow for anything beside it), with status icons and pips sharing one row under it. The bar, the HP number and your
  "seeing: A" line (in your name row, on the side away from your name) never move when icons come and go;
  only the icon area grows downward. The opponent's
  drawing area starts below the frame's measured height, so it moves instead of being covered.
- **Static things keep their size:** a health bar never shrinks when icons or chips come and go.
- **Words, not just color or tiny letters,** for anything you must read fast (colorblind and low-vision players).
- **"Can't act" goes on your hand** (a draining ring and one short word); other statuses are icons
  (`statusIcons.ts`, never a text tag). Custom line icons, not emoji.
- **Same thing, same place, every side:** your frame, theirs and the 2v2 cards use the same pieces.
- **No readied-spell name over their drawing:** the drawing itself pulses when ready.
- **Bars stay at the top of each half** in portrait (bars meeting in the middle was tried and dropped: result
  buttons covered them).
- **Prompts go where you're looking:** "PUSH" is drawn on the glowing hand.
- **One small round menu button** bottom-right; the dummy's buttons bottom-left (they can be tucked away).
