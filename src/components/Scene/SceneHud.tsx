"use client";

import { useEffect } from "react";
import { sceneController } from "@/lib/scene/trackController";
import { DistanceModeControl } from "./DistanceModeControl";
import { NeoViewHud } from "./NeoViewHud";
import { RulerHud } from "./RulerHud";
import { TrackReadout } from "./TrackReadout";

export interface SceneHudProps {
  /**
   * False while a panel or the list is open: Esc then closes that, and is not
   * also a move along the track.
   */
  escapeEnabled: boolean;
}

// A focused control keeps Space for itself (a button, a link, a field).
const OWN_SPACE_SELECTOR =
  'button, a[href], summary, select, textarea, input:not([type="range"]), [role="button"], [contenteditable="true"]';

const MODIFIER_ONLY_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement && target.type !== "range"))
  );
}

/**
 * The HUD host: mounted once, with a slot for each later ticket (the ruler,
 * the NEO view, the distance control) and the track's readout, slider and
 * Skip. It also owns the keys: Space plays or pauses, `[` and `]` step
 * between stops, Esc goes back toward Today. Any other key, a press anywhere
 * and a wheel turn stop an automatic move (spec Slice 10, rule 1).
 */
export default function SceneHud({ escapeEnabled }: SceneHudProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (MODIFIER_ONLY_KEYS.has(event.key)) return;

      const target = event.target;
      switch (event.key) {
        case " ":
          if (target instanceof Element && target.closest(OWN_SPACE_SELECTOR)) {
            sceneController.interrupt();
            return;
          }
          event.preventDefault();
          sceneController.togglePlay();
          return;
        case "[":
        case "]":
          if (isEditable(target)) return;
          sceneController.step(event.key === "]" ? "next" : "prev");
          return;
        case "Escape":
          if (!escapeEnabled) return;
          sceneController.escape();
          return;
        default:
          sceneController.interrupt();
      }
    };
    const onPress = (event: Event) => {
      // Skip hides itself the moment a move stops; leave it to its own click.
      if (event.target instanceof Element && event.target.closest("[data-skip]")) {
        return;
      }
      sceneController.interrupt();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("pointerdown", onPress, true);
    window.addEventListener("wheel", onPress, { capture: true, passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("pointerdown", onPress, true);
      window.removeEventListener("wheel", onPress, true);
    };
  }, [escapeEnabled]);

  return (
    <div
      data-testid="scene-hud"
      className="pointer-events-none absolute inset-x-3 bottom-[7.75rem] z-10 flex flex-col items-center gap-2 sm:inset-x-4 sm:bottom-24"
    >
      <NeoViewHud />
      <RulerHud />
      <DistanceModeControl />
      <TrackReadout />
    </div>
  );
}
