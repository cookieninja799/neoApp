import type { ScenePick } from "./tourVisibility";

/**
 * The Scene's picks on NEOs (a press on a NEO's hit area, the one that opens its panel), as they
 * happen. `NeoObject` records each; the label layer reads the newest it has not read, so the NEO a
 * tap names is the one whose panel opened (`tappedAfterPick`): one source of truth.
 */
let latest: (ScenePick & { readonly seq: number }) | null = null;
let seq = 0;

export const scenePicks = {
  record(id: string, pointerType: string | undefined): void {
    seq += 1;
    latest = { id, touch: pointerType === "touch", seq };
  },
  /** The newest pick after `seen` (a sequence number), or null. */
  since(seen: number): (ScenePick & { readonly seq: number }) | null {
    return latest !== null && latest.seq > seen ? latest : null;
  },
  /** The sequence number of the newest pick (0 before any). */
  last(): number {
    return seq;
  },
};
