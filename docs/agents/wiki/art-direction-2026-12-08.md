# Art direction, the HUD and the tour's text: the user's words, 2026-12-08

What the user said on 2026-12-08, to the twenty-second chief-of-staff session, after looking at the tour on a running build. A dated record of their words and the chief of staff's readings; not the state of the code and not a spec. Related: [awwwards-audit-2026-12-08](awwwards-audit-2026-12-08.md), [hud-at-the-right-moment-2026-12-07](hud-at-the-right-moment-2026-12-07.md), [guided-tour-2026-12-07](guided-tour-2026-12-07.md).

## The words (2026-12-08, the user; spelling is theirs)

On the tour's view beside a rock (screenshot A below):

> "neo is so far up on the screen and is really dark"

On the pill labels and the wide view (screenshot B):

> "these pill tags are still distracting the ones that label neos
> also like the tiny low polys neos from this view rather than the drawn neosand trails"

On the light run:

> "also when you hit run at light speed in compressed distances view im not sure thing actually happen"

On art direction and type:

> "as for art direction im leaning towards like a modern low poly kinda like outer wilds but more low poly. the typography font and like ui stuff im like jetbreains nerdfont and similar style and spacing as like omarchy widgets like [image 10]"

On the HUD:

> "the hud is still very not visually pleasant yet"

On text animation:

> "maybe text animations would help like a modern riced out zsh shell and typing aniations for subtiles for the tour so we know whats going on on each next slide step thing"

And on the open tickets:

> "im not what the other tickets add or improve but these are my gripes rn"

(The same message also paused Gemini: see [gemini-pause-2026-12-08](gemini-pause-2026-12-08.md).)

## The three screenshots

Described by the records subagent from the images the user attached (the files were in the session's image folder and are not kept in the repo).

- **A, the tour's beside-a-rock view (1877 by 1057).** Near-black navy sky with small stars. The rock, a cratered grey-brown lump, sits in the top third of the frame, centred a little right, about 310 px across; its whole lit face is black and only a thin rim on the right shows colour. Top left a bordered title card ("Today's NEOs", "2026-12-08 UTC · 6 NEOs", a `NASA` tag). Top right a "Today's NEOs list" button. Left, an "Earth" back button with a `DRAWN` tag. Bottom centre a caption card in the Inter typeface: "From here Earth is 5.5 million km away (14.2 lunar distances) and looks about 1/4th as wide as the full Moon does from your backyard", a `NASA` tag, then a row "(2016 NV) CLOSEST", "Miss distance: 5.5 million km `NASA`", "Speed: 10.4 km/s `NASA`", "View, shape and spin: `DRAWN`", "Rock drawn at 43% of its true size `DRAWN`". Under it "Skip" and a blue "Next Scroll or press Next". The lower two thirds of the frame are empty sky.
- **B, a pill label on a NEO (small crop).** A white dot inside a rounded outlined pill reading "(2015 VC105)" and "170 lunar distances", with a short grey line and a smaller dot to its left (the trail).
- **Image 10, the style reference (an Omarchy Wi-Fi widget, 473 by 694).** A dark near-black panel with a thin border and rounded corners. Everything is in one monospace face (the user names JetBrains Mono Nerd Font) at one or two sizes. A header row: a Wi-Fi glyph, the network name "Cheeks Lan" in regular weight, beneath it "HAULING BYTES" in small caps, dim grey, with letter spacing; at the right a QR glyph, a gauge glyph and a toggle. Below, a two-column block of tight rows, label in dim grey on the left and value in white on the right ("Ping 31 ms", "Packet Loss 0%", "Downloaded 5.26 GB"). Thin hairline dividers between sections. Section labels such as "WI-FI BAND: 5GHZ", "DNS PROVIDER", "KNOWN NETWORKS", "OTHER NETWORKS" in small caps, dim grey, spaced. A row of four thin outlined buttons ("DHCP", "Cloudflare", "Google", "Custom"), the selected one filled a slightly lighter grey. List rows with a glyph on the left, a name, and a lock glyph on the right; the connected row has a lighter grey highlight band and a dim second line "Connected". One accent: none beyond grey and white. No drop shadows, no colour fills, no gradients.

## The chief of staff's readings (not the user's words, not confirmed)

- These words are input to the art-direction spec. The user on 2026-12-08 placed that spec "after tour" ([awwwards-audit-2026-12-08](awwwards-audit-2026-12-08.md)). Whether these words move it earlier was not asked when this page was written; ask once before starting it.
- The direction as the user states it: a modern low-poly look "kinda like outer wilds but more low poly"; JetBrains Mono Nerd Font for type; Omarchy widget spacing and style for the UI (dark panel, small-caps section labels, tight rows, thin outlined buttons, glyphs); typing animations for the tour's subtitles, in the spirit of a "riced out zsh shell". The user said they are "leaning", not decided.
- Likely touches: connected-system 25 (type and colour system for the overlay, `needs-triage`, waits for this direction); guided-tour 03 (hidden names, one dim line); guided-tour 02 (captions beside things); the NEO markers and trails of connected-system 09. New tickets were filed for the two gripes no ticket owned: a typing animation for the tour's text, and the wide view's low-poly rocks against the drawn markers and trails ([connected-system 27](../../plans/connected-system/issues/27-low-poly-rocks-in-the-wide-view.md), [guided-tour 07](../../plans/guided-tour/issues/07-typing-animation-for-the-tours-text.md)).
- A font is a `next/font` change in `src/app/layout.tsx` and may be a new dependency. JetBrains Mono is open source (SIL OFL); a Nerd Font patched build adds glyphs. Whether to ship it is a decision for the spec; the user said a new dependency is theirs ([permissions.md](../permissions.md)).

## Does any of it go against docs/VISION.md? (the chief of staff's reading)

Checked against `docs/VISION.md` on 2026-12-08. None of it goes against a principle.

- Principle 2 ("Shapes, textures, glow and approach directions are invented") covers a low-poly style: the shapes are the art's to choose, and the data still sets count, sizes, speeds and distances.
- Principle 3 ("An invented one never poses as real") still binds: a typing animation or a quieter tag must not make a drawn number look like NASA's. Numbers one tap away stays true.
- Principle 4 ("Inform, don't alarm"): a code-terminal look must keep the calm tone; terminal words such as "ERROR" or red alert colours would go against it. Not something the user asked for.
- Principle 5 ("Spectacle beats information density") agrees with hiding pills and a calmer HUD.
- Principle 7: a typing animation needs a reduced-motion form (the whole line shown at once); the guided-tour tickets already require one for each beat.
- One reading worth saying: "a modern riced out zsh shell" is a mood, and a terminal look can slide into a dashboard, which the user rejected on 2026-12-07 ([hud-at-the-right-moment-2026-12-07](hud-at-the-right-moment-2026-12-07.md)). The spec should settle how much of the widget style is used and where.
- A kids-and-laymen audience ([project-background](project-background.md)) and a monospace, glyph-heavy style may pull apart; not asked.

## Later the same day (2026-12-08, 11:11 EST by omarchy's clock)

The chief of staff asked: "2. Art direction before guided-tour 02 and 03, with one throwaway prototype (still open from before): yes or no? I recommend yes." The user, in one answer that also covered the Gemini tooling ticket:

> "yes to both as for the note on the termnial line animations its meant for in the moment situations working like close captions the rest of the ui and stuff doesn't need to adopt it if it makes it feel like a dashboard but i doubt it if we use it right and in the right time"

- Superseded 2026-12-08: the "after tour" order for the art-direction spec ([awwwards-audit-2026-12-08](awwwards-audit-2026-12-08.md), and "whether these words move it earlier was not asked" above, both left as written). The user's yes puts the art-direction work before guided-tour 02 and 03, with one throwaway prototype. Reading (the chief of staff's): guided-tour 01 has landed; 04 and 05 stay blocked by 02 and 03 as before, so they wait for the art direction too; connected-system 25 and guided-tour 07 are reshaped by it.
- The clarification on the typing animation, the chief of staff's reading and not the user's words: typed lines are for in-the-moment narration, working like closed captions (the tour's steps, and the like). The rest of the UI need not adopt the terminal animation, and should not where it would make the app feel like a dashboard; the user doubts it would "if we use it right and in the right time". This narrows [guided-tour 07](../../plans/guided-tour/issues/07-typing-animation-for-the-tours-text.md) to captions and narration, and answers the dashboard worry in the Vision section above in part.

## Reversed, 2026-12-08, 11:17 EST by omarchy's clock

The user, about ten minutes after "yes to both":

> "i think the real art direction decsion become more clear after we finsih up the guided tour tickets and all the other gripes then itd be easier to lokcin a art direction"

- Superseded: the "before guided-tour 02 and 03, with one throwaway prototype" yes in the section above (left as written). The art direction is decided after the guided-tour tickets and the other gripes.
- Reading (the chief of staff's, unconfirmed): "the other gripes" means the six in this page's ticket table (rock high and dark, pill labels, low-poly rocks in the wide view, light run in compressed view, the HUD, the tour's typed text); the tickets that need the direction (connected-system 25 and 27, guided-tour 07) wait for it; no spec, grilling brief or prototype is started until then.
- What happened: an Opus builder (`proto-art`) was dispatched at the earlier yes on the branch `prototype-art-direction` (main PC, not pushed). The chief of staff stopped it. It ended at `713e4e3` with only a dials module and `PROTOTYPE-NOTES.md` (nothing mounted, no screenshots). The branch is kept for when the direction is decided. Its brief lived in `/tmp` only.
- Dispatched about 11:15 to 11:20 EST on the main PC, all Opus, on the user's pause (Gemini): `gt02` (guided-tour 02, lane C), `gt03` (guided-tour 03, lane D), `wt19` (workflow-tooling 19, lane B).

## A further condition, 2026-12-11 about 09:55 EST

With guided-tour 01 to 05 landed, the thirty-sixth chief-of-staff session asked whether to triage the tour follow-ups first or start art direction now. The user, after hearing that orbiting a rock is connected-system 20 and not 05:

> "i don't think we should set an art direction if we are still not covering all the items from the original prototype yet"

- Added to the 11:17 order above (not superseding it): the art direction also waits until `master` covers every item of the first prototype. The gap lists are [prototype-gap-list-2026-12-06](prototype-gap-list-2026-12-06.md) and [prototype-audit-2026-12-07](prototype-audit-2026-12-07.md); a fresh check of each item against `master` was started the same morning.
