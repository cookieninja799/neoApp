import { describe, expect, it } from "vitest";
import * as dimLineCopy from "@/lib/scene/copy.dimLine";
import {
  DIM_LINE_LABEL,
  LIGHT_SPEED_LABEL,
  READOUT_FOLD_LABEL,
} from "@/lib/scene/copy.dimLine";
import { KEY_LABEL, MORE_LABEL } from "@/lib/scene/copy.opening";
import { hasTourBannedWord } from "@/lib/scene/copy.tour";

const BRITISH_SPELLING =
  /\b(kilometres?|metres?|centre|centred|colour|neighbour\w*|metre|grey|analyse)\b/i;

describe("copy.dimLine", () => {
  it("names the line's own controls in the ticket's words", () => {
    expect(DIM_LINE_LABEL).toBe("Scene controls");
    expect(LIGHT_SPEED_LABEL).toBe("Light speed");
    expect(READOUT_FOLD_LABEL).toBe("Distance from Earth");
    // Reused from ticket 16, not copied.
    expect(KEY_LABEL).toBe("Key");
    expect(MORE_LABEL).toBe("More");
  });

  it("exports only short, calm, American-spelled strings with no banned words", () => {
    const strings: string[] = Object.values(dimLineCopy as Record<string, unknown>).filter(
      (value): value is string => typeof value === "string",
    );
    expect(strings.length).toBe(3);
    for (const text of strings) {
      expect(text.trim().length).toBeGreaterThan(0);
      // A label in one dim line stays short: at most three words.
      expect(text.split(/\s+/).length).toBeLessThanOrEqual(3);
      expect(hasTourBannedWord(text)).toBe(false);
      expect(text).not.toMatch(BRITISH_SPELLING);
    }
  });
});
