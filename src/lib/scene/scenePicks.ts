import type { ScenePick } from "./tourVisibility";

/**
 * The Scene's picks on NEOs (a press on a NEO's hit area, the one that opens its panel), as they
 * happen. `NeoObject` records each; the label layer reads the newest it has not read, so the NEO a
 * tap names is the one whose panel opened (`tappedAfterPick`): one source of truth.
 *
 * A click may carry no pointer type (iOS Safari before 18.2 strips it): then the last press's
 * type, which the label layer notes on every pointerdown (`noteDown`), says whether it was a
 * finger.
 */
let latest: (ScenePick & { readonly seq: number }) | null = null;
let seq = 0;
let lastDownType = "";

export const scenePicks = {
  /** The pointer type of the last press anywhere (the label layer hears every pointerdown). */
  noteDown(pointerType: string): void {
    lastDownType = pointerType;
  },
  record(id: string, pointerType: string | undefined): void {
    seq += 1;
    const type = pointerType || lastDownType;
    latest = { id, touch: type === "touch", seq };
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
