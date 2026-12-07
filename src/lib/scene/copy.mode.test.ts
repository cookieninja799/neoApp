import { describe, expect, it } from "vitest";
import * as copy from "@/lib/scene/copy.mode";
import { COMPRESSED_LEGEND, TRUE_LEGEND } from "@/lib/scene/copy";

const ALARM_WORDS = /\b(danger|dangerous|threat|threats|hazardous|impact)\b/i;
const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|grey|analyse)\b/i;

describe("copy.mode", () => {
  it("every string is calm American text", () => {
    const strings = Object.values(copy).filter((v) => typeof v === "string");
    expect(strings.length).toBeGreaterThanOrEqual(3);
    for (const value of strings) {
      expect(value.trim().length).toBeGreaterThan(0);
      expect(value).not.toMatch(ALARM_WORDS);
      expect(value).not.toMatch(BRITISH_SPELLING);
    }
  });

  it("the readout in the compressed mode says compressed and names the rings, with no distance", () => {
    expect(copy.COMPRESSED_READOUT_LINE).toMatch(/compressed/i);
    expect(copy.COMPRESSED_READOUT_LINE).toContain("Moon");
    expect(copy.COMPRESSED_READOUT_LINE).not.toMatch(/\bkm\b|lunar distance|light takes/i);
  });

  it("the legend wording by mode reuses the Scene copy, and a blend is labeled compressed", () => {
    expect(copy.legendLineFor(0)).toBe(TRUE_LEGEND);
    expect(copy.legendLineFor(1)).toBe(COMPRESSED_LEGEND);
    expect(copy.legendLineFor(0.4)).toBe(COMPRESSED_LEGEND);
    expect(copy.isCompressedShown(0)).toBe(false);
    expect(copy.isCompressedShown(0.01)).toBe(true);
  });

  it("announces a switch in words", () => {
    expect(copy.modeAnnouncement(1)).toMatch(/compressed/i);
    expect(copy.modeAnnouncement(0)).toMatch(/true/i);
  });
});
