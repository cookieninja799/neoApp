# Links for "light travel time"

Researched 2026-12-06. Every page below was fetched that day and the quoted text came from the fetch. Question: which NASA or JPL pages should the "light travel time" explainer link to? Today it links to `https://spaceplace.nasa.gov/light-year/en/`. Audience (the user, 2026-12-06): kid and layman friendly first, with room for experts.

## Recommendation

- **Layman link (primary):** `https://science.nasa.gov/mission/webb/science-overview/science-explainers/how-does-webb-see-back-in-time`
- **Expert link (optional "more detail"):** `https://ssd.jpl.nasa.gov/horizons/manual.html`, the JPL Horizons manual, whose Observer Table quantity 21 is the one-way light-time.
- Replace the current link. It gives only the Sun (8.3 minutes) and never gives a Moon time or a unit like the lunar distance (LD), which is what the page's explainer uses.

## What fits

### Layman: NASA Science, "How does Webb see back in time?" (loads, 2026-12-06)

Gives the Moon, the nearest case to a NEO's lunar-distance reading, then the planets, in plain words.

- "Despite our Moon's closeness, the light from it is still 1.3 seconds old by the time it reaches your eyes."
- "Light takes around 1.3 seconds to travel the distance to Earth."
- "light from the planet Neptune takes about four hours to cross the solar system"

This matches the 1 LD of about 1.28 light-seconds figure. Caveat: the page is about the Webb telescope seeing back in time, so the light-travel idea is the lead-in, not the topic. It does not say "light travel time" as a term, and it does not mention the Sun's 8-minute figure.

### Expert: JPL Horizons manual (loads, 2026-12-06)

The page is about 196,000 characters; the relevant part is in the Observer Table quantity definitions.

- Quantity 21, "One-way down-leg light-time" (column `1-way_down_LT`, minutes): "Target one-way down-leg light-time, as seen by observer." and "The elapsed time since light (observed at print-time) left or reflected off the target."
- Also: astrometric coordinates account for "the finite but varying amount of time it takes light to travel from the target to the observer."

Horizons is the JPL tool that gives NEO ephemerides, so it is the primary source for how light-time is defined for these objects. It is a long reference, not an explainer.

## Ruled out

- `https://spaceplace.nasa.gov/light-year/en/` (the current link). Loads. Only the Sun: light from the Sun takes "about 8.3 minutes to reach us". Nothing on the Moon or the planets, and no light-seconds. It is about light-years, so it teaches a different idea.
- `https://cneos.jpl.nasa.gov/glossary/` (CNEOS glossary). Loads, but has no entry for light-time, light time or light travel time.
- `https://eyes.nasa.gov/dsn/dsn.html` (Deep Space Network Now). Loads, but the fetched text does not mention round-trip or one-way light time. The page is built by script, so the fetch may have missed it; I could not confirm it, so do not link it for this.
- `https://mars.nasa.gov/mgs/faqs/faq_mplan.html` (Mars Global Surveyor FAQ). A search snippet says it defines "one-way light time", but the URL now redirects (302) to the generic mission page `https://science.nasa.gov/mission/mars-global-surveyor/`. I did not confirm the definition there, so it is not recommended.
- `https://www.nasa.gov/missions/tech-demonstration/space-communications-7-things-you-need-to-know/` (loads). Good wording for Mars ("At Mars' closest approach — about 35 million miles away — the delay is about four minutes."; "When the planets are at their greatest distance ... the delay is around 24 minutes."), but it has no Moon figure, and is about communications, not about where an NEO sits. A reasonable alternative layman link if the Webb page is judged too off-topic.

## Not checked

- The Horizons Observer Table text was read through a fetch summary, not the raw HTML. The section anchor was not verified, so link the page, not an anchor.
