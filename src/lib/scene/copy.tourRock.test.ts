import { describe, expect, it } from "vitest";
import * as copy from "@/lib/scene/copy.tourRock";
import { hasTourBannedWord } from "@/lib/scene/copy.tour";

const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse|favourite)\b/i;
// Beyond the plan's list: no hit or no-hit wording of any kind (Vision tension 2).
const HIT_WORDS = /\b(hit|hits|strike|strikes|collide|collision|risk|safe|safely|harmless|fear|worry)\b/i;

function expectCalm(text: string): void {
  expect(text.trim().length, text).toBeGreaterThan(0);
  expect(hasTourBannedWord(text), text).toBe(false);
  expect(text, text).not.toMatch(BRITISH_SPELLING);
  expect(text.replace(/potentially hazardous/gi, ""), text).not.toMatch(HIT_WORDS);
}

const SAMPLE_LUNAR = [0.05, 0.3, 0.4, 0.94, 0.95, 1, 1.04, 1.05, 2.37, 9.96, 10, 14.2, 105.4];

describe("copy beside a rock (guided tour 05)", () => {
  it("every string constant and every line it can build is calm American text with no hit or no-hit claim", () => {
    for (const [name, value] of Object.entries(copy)) {
      if (typeof value === "string") expectCalm(value);
      else expect(typeof value, name).toBe("function");
    }
    for (const lunar of SAMPLE_LUNAR) expectCalm(copy.passLine(lunar));
    for (const ratio of [0.0003, 0.035, 0.25, 1, 3.4]) expectCalm(copy.twoDiscsDescription(ratio));
    expectCalm(copy.classificationLine(true));
    expectCalm(copy.classificationLine(false));
  });

  it("states how many times farther than the Moon it passes: whole numbers from 10, one decimal below", () => {
    expect(copy.passLine(14.2)).toBe("It passes 14 times farther away than the Moon.");
    expect(copy.passLine(105.4)).toBe("It passes 105 times farther away than the Moon.");
    expect(copy.passLine(2.37)).toBe("It passes 2.4 times farther away than the Moon.");
    // One decimal up to 10, whole numbers from 10.
    expect(copy.passLine(9.54)).toBe("It passes 9.5 times farther away than the Moon.");
    expect(copy.passLine(10.4)).toBe("It passes 10 times farther away than the Moon.");
    expect(copy.passLine(1.05)).toBe("It passes 1.1 times farther away than the Moon.");
  });

  it("states the true number on a close-pass day, inside the Moon's orbit, as it is", () => {
    expect(copy.passLine(0.4)).toBe("It passes at 0.4 times the Moon's distance.");
    expect(copy.passLine(0.3)).toBe("It passes at 0.3 times the Moon's distance.");
    expect(copy.passLine(0.05)).toBe("It passes at 0.05 times the Moon's distance.");
    expect(copy.passLine(1)).toBe("It passes at about the Moon's distance.");
    expect(copy.passLine(0.95)).toBe("It passes at about the Moon's distance.");
  });

  it("gives NASA's classification in the glossary's words, for a Potentially hazardous rock and for any other", () => {
    expect(copy.classificationLine(true)).toMatch(/^Potentially hazardous is NASA's classification/);
    expect(copy.classificationLine(true)).toMatch(/long term/);
    expect(copy.classificationLine(false)).toMatch(/NASA does not classify this NEO as Potentially hazardous/);
  });

  it("describes the two discs in words with the true ratio", () => {
    expect(copy.twoDiscsDescription(0.25)).toBe(
      "The full Moon from Earth beside Earth from here, at their true ratio: Earth from here is 25% as wide."
    );
    expect(copy.twoDiscsDescription(0.035)).toMatch(/3\.5% as wide/);
    expect(copy.twoDiscsDescription(0.0003)).toMatch(/0\.03% as wide/);
  });

  it("links out to NASA's page on how NEOs are watched", () => {
    expect(copy.NASA_WATCH_URL).toBe("https://science.nasa.gov/planetary-defense/");
    expect(copy.NASA_WATCH_LABEL).toBe("How NASA watches NEOs");
  });
});
