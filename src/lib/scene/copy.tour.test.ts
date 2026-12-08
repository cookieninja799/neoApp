import { describe, expect, it } from "vitest";
import * as tourCopy from "@/lib/scene/copy.tour";
import {
  BEAT1_DESCRIPTION,
  BEAT1_HEADING,
  LUNAR_DISTANCE_GLOSS,
  MORE_ABOUT_NEOS_LABEL,
  MORE_ABOUT_NEOS_URL,
  NEXT_CUE_DESKTOP,
  NEXT_CUE_PHONE,
  NEXT_LABEL,
  POTENTIALLY_HAZARDOUS_NOTE,
  RESTART_TOUR_LABEL,
  SKIP_LABEL,
  TOUR_BANNED_PATTERNS,
  formatBeat1NeoLine,
  formatMoreNeosLine,
  hasTourBannedWord,
} from "@/lib/scene/copy.tour";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";

const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|metre|grey|analyse)\b/i;

function expectCalmAmericanTourText(text: string): void {
  expect(text.trim().length).toBeGreaterThan(0);
  expect(hasTourBannedWord(text)).toBe(false);
  expect(text).not.toMatch(BRITISH_SPELLING);
}

describe("TOUR_BANNED_PATTERNS and hasTourBannedWord", () => {
  it("exports the spec's banned words and impact-claim patterns for tickets 02-05", () => {
    expect(TOUR_BANNED_PATTERNS.length).toBeGreaterThanOrEqual(8);
    const bannedSamples = [
      "This asteroid is a danger to Earth",
      "A serious threat approaches",
      "The most dangerous object today",
      "This rock is hazardous",
      "It will hit Earth next week",
      "None of them won't hit us",
      "It will not hit Earth",
      "You are completely safe today",
      "There is no risk tonight",
      "An impact is unlikely",
    ];
    for (const sample of bannedSamples) {
      expect(hasTourBannedWord(sample), `expected banned: ${sample}`).toBe(true);
    }
  });

  it("allows NASA's exact classification phrase 'Potentially hazardous' and the glossary's exact sentence", () => {
    expect(
      hasTourBannedWord(
        "Potentially hazardous is NASA's classification of a NEO whose orbit comes close to Earth's and which is above a size threshold. It describes the orbit over the long term. It is not a danger on the day shown.",
      ),
    ).toBe(false);
    // Standalone "danger" outside that exact glossary sentence is still banned.
    expect(hasTourBannedWord("This object is a danger today.")).toBe(true);
  });
});

describe("copy.tour constants", () => {
  it("provides beat 1 heading, description, NASA link, and tour controls", () => {
    expect(BEAT1_HEADING).toBe("What are NEOs?");
    expect(BEAT1_DESCRIPTION).toMatch(/near-Earth object/i);
    expect(BEAT1_DESCRIPTION).toMatch(/orbit/i);
    expect(MORE_ABOUT_NEOS_LABEL).toBe("More about NEOs");
    expect(new URL(MORE_ABOUT_NEOS_URL).protocol).toBe("https:");
    expect(new URL(MORE_ABOUT_NEOS_URL).hostname).toMatch(/(^|\.)nasa\.gov$/);
    expect(SKIP_LABEL).toBe("Skip");
    expect(NEXT_LABEL).toBe("Next");
    expect(NEXT_CUE_DESKTOP).toBe("Scroll or press Next");
    expect(NEXT_CUE_PHONE).toBe("Swipe up or tap Next");
    expect(RESTART_TOUR_LABEL).toBe("Start the tour again");
    expect(POTENTIALLY_HAZARDOUS_NOTE).toMatch(/Potentially hazardous/);
    expect(POTENTIALLY_HAZARDOUS_NOTE).toMatch(/NASA/);
    expect(POTENTIALLY_HAZARDOUS_NOTE).toMatch(/size threshold/);
    expect(POTENTIALLY_HAZARDOUS_NOTE).toMatch(/It is not a danger on the day shown\./);
    expect(LUNAR_DISTANCE_GLOSS).toBe(
      "A lunar distance is the distance from Earth to the Moon, about 384,400 km.",
    );
  });

  it("exports only non-empty, calm, American-spelled strings with no banned words", () => {
    const strings = Object.entries(tourCopy).filter(
      ([, value]) => typeof value === "string",
    );
    expect(strings.length).toBeGreaterThanOrEqual(10);
    for (const [, value] of strings) {
      expectCalmAmericanTourText(value as string);
    }
  });
});

describe("formatBeat1NeoLine", () => {
  it("formats each NEO with name, Miss distance in lunar distances, size, and Closest tag", () => {
    const line = formatBeat1NeoLine(FAR_DAY[0], { closest: true });
    expect(line.name).toBe("(fixture far 1)");
    expect(line.distanceText).toMatch(/105 lunar distances|104\.6 lunar distances/);
    expect(line.sizeText).toBe("120–270 meters (estimated)");
    expect(line.sizeTag).toBe("NASA");
    expect(line.closestTag).toBe("Closest");
    expect(line.summary).toContain("(fixture far 1)");
    expect(line.summary).toContain("Closest");
    expectCalmAmericanTourText(line.summary);
  });

  it("says 'Diameter not reported' when NASA gives no diameter", () => {
    const noSize = {
      ...CLOSE_PASS_DAY[0],
      estimatedDiameterMeters: { min: Number.NaN, max: Number.NaN },
    };
    const line = formatBeat1NeoLine(noSize, { closest: false });
    expect(line.sizeText).toBe("Diameter not reported");
    expect(line.closestTag).toBeNull();
    expectCalmAmericanTourText(line.summary);
  });

  it("stays calm and American-spelled across both fixture days", () => {
    for (const day of [FAR_DAY, CLOSE_PASS_DAY]) {
      day.forEach((neo, idx) => {
        const line = formatBeat1NeoLine(neo, { closest: idx === 0 });
        expectCalmAmericanTourText(line.summary);
      });
    }
  });
});

describe("formatMoreNeosLine", () => {
  it("formats the overflow count for phone", () => {
    expect(formatMoreNeosLine(8)).toBe("and 8 more");
    expect(formatMoreNeosLine(1)).toBe("and 1 more");
    expectCalmAmericanTourText(formatMoreNeosLine(8));
  });
});
