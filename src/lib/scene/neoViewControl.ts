/**
 * What starts, steps and ends a view from a NEO: the actions the panel's
 * button, the HUD's buttons and keys, and a double tap all share, and the
 * details of today's NEOs the HUD words its pill and caption from. Pure: no
 * DOM, no `three`; the store and the controller are passed in so a test can
 * drive them.
 *
 * The camera itself is moved by `NeoViewLayer`, which watches the Scene
 * state's NEO view target; these actions only set that target.
 */
import type { Neo } from "@/lib/neo/types";
import { stepNeoView, type CameraTrack, type StepDirection } from "@/lib/scene/track";
import { sceneStore, type SceneStore } from "@/lib/scene/sceneState";
import { sceneController, type TrackController } from "@/lib/scene/trackController";

// ---------------------------------------------------------------------------
// The NEOs' details for the HUD (name, Miss distance, speed)
// ---------------------------------------------------------------------------

const knownNeos = new Map<string, Neo>();

/** Today's NEOs, for the pill and caption. Replaces what was known. */
export function registerNeos(neos: readonly Neo[]): void {
  knownNeos.clear();
  for (const neo of neos) knownNeos.set(neo.id, neo);
}

/** One NEO's details, added to what is known (the panel does this for the NEO it shows). */
export function registerNeo(neo: Neo): void {
  knownNeos.set(neo.id, neo);
}

export function getKnownNeo(id: string): Neo | undefined {
  return knownNeos.get(id);
}

// ---------------------------------------------------------------------------
// Actions
// ---------------------------------------------------------------------------

export interface NeoViewControl {
  /** Go to a NEO's view. False (and nothing changes) when the track has no view for that id. */
  enter(neoId: string): boolean;
  /** Step to the previous or next NEO's view; from no view, `next` goes to the nearest. */
  step(direction: StepDirection): boolean;
  /** Leave the view and go back toward Today (the same as `Esc`). */
  exit(): void;
  /** Leave the view and go to the Earth stop. */
  backToEarth(): void;
}

function hasNeoStop(track: CameraTrack | null, neoId: string): boolean {
  return track?.neoStops.some((stop) => stop.neoId === neoId) ?? false;
}

export function createNeoViewControl(
  store: SceneStore,
  controller: Pick<TrackController, "interrupt" | "goToStop" | "escape">,
): NeoViewControl {
  return {
    enter(neoId) {
      if (!hasNeoStop(store.getState().track, neoId)) return false;
      controller.interrupt();
      store.setNeoViewTarget(neoId);
      return true;
    },

    step(direction) {
      const { track, neoViewTarget } = store.getState();
      if (!track) return false;
      const next = stepNeoView(track, neoViewTarget, direction);
      // At the ends the view does not wrap or move: nothing happens and nothing is said.
      if (!next || next.neoId === neoViewTarget) return false;
      controller.interrupt();
      store.setNeoViewTarget(next.neoId);
      return true;
    },

    exit() {
      if (store.getState().neoViewTarget === null) return;
      controller.escape();
    },

    backToEarth() {
      if (store.getState().neoViewTarget === null) return;
      controller.interrupt();
      store.setNeoViewTarget(null);
      controller.goToStop("earth");
    },
  };
}

/** The one set of actions the Scene and its HUD share, on the shared store and controller. */
export const neoViewControl: NeoViewControl = createNeoViewControl(
  sceneStore,
  sceneController,
);
