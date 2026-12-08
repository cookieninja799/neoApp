"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { tourController } from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { sceneController } from "@/lib/scene/trackController";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useTourState } from "@/lib/scene/useTourState";
import { DimLine } from "./DimLine";
import { NeoViewHud } from "./NeoViewHud";

export interface SceneHudProps {
  /**
   * False while a panel or the list is open: Esc then closes that, and is not
   * also a move along the track.
   */
  escapeEnabled: boolean;
  /** The NEO panel or the list is open at the right edge (desktop): the NEO view's card keeps left of it. */
  sidePanelOpen?: boolean;
  /** Opens the closest NEO's panel, from the readout's "Closest today". */
  onSelectClosest?: (closest: ClosestNeo) => void;
}

/**
 * Free exploration's HUD (guided-tour 03, the HUD verdict of 2026-12-07): no cards at rest. The
 * readout, the stops column and the legend that ticket 16 placed here are gone from the screen;
 * their parts are on the dim line or one press from it (`DimLine.tsx`, with the phone's table of
 * stay, fold or drop), and `freeExplorationPlaces` in `tourVisibility.ts` names where each went.
 */

// A focused control keeps Space for itself (a button, a link, a field).
export const OWN_SPACE_SELECTOR =
  'button, a[href], summary, select, textarea, input:not([type="range"]), [role="button"], [contenteditable="true"]';

export const MODIFIER_ONLY_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

export function isEditable(target: unknown): boolean {
  return (
    typeof HTMLElement !== "undefined" &&
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement && target.type !== "range"))
  );
}

/**
 * The HUD host in free exploration: the dim line on the bottom edge, and at a NEO view that
 * view's card just above it. Nothing during the tour (the tour's own HUD is `TourHud`).
 *
 * It also owns the keys: Space plays or pauses, `[` and `]` step between
 * stops, Esc goes back toward Today. Any other key, a press anywhere and a
 * wheel turn stop an automatic move (spec Slice 10, rule 1).
 */
export default function SceneHud({
  escapeEnabled,
  sidePanelOpen = false,
  onSelectClosest,
}: SceneHudProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (MODIFIER_ONLY_KEYS.has(event.key)) return;
      const tourPhase = tourController.getState().phase;
      const target = event.target;
      // Enter or Space on Skip is Skip's own click: stopping the move first would
      // hide the button before its click lands (as a press on it already is).
      if (
        (event.key === "Enter" || event.key === " ") &&
        target instanceof Element &&
        target.closest("[data-skip]")
      ) {
        return;
      }
      switch (event.key) {
        case " ":
          if (tourInputOwner(tourPhase, "key-space") !== "track") return;
          if (target instanceof Element && target.closest(OWN_SPACE_SELECTOR)) {
            sceneController.interrupt();
            return;
          }
          event.preventDefault();
          sceneController.togglePlay();
          return;
        case "[":
        case "]":
          if (tourInputOwner(tourPhase, "key-bracket") !== "track") return;
          if (isEditable(target)) return;
          sceneController.step(event.key === "]" ? "next" : "prev");
          return;
        case "Escape":
          if (tourInputOwner(tourPhase, "key-escape") !== "track") return;
          if (!escapeEnabled) return;
          sceneController.escape();
          return;
        default:
          if (tourPhase !== "ended") return;
          sceneController.interrupt();
      }
    };
    const onPress = (event: Event) => {
      if (tourController.getState().phase !== "ended") return;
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

  const phone = usePhoneLayout();
  const { neoViewTarget } = useSceneState();
  const tour = useTourState();
  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
  });
  const inNeoView = neoViewTarget !== null;

  if (!visibility.showSceneHud) {
    return null;
  }

  // While the NEO panel or the list holds the right edge (desktop), a NEO view's card keeps to
  // the left of it rather than sitting under it. The line itself does not move.
  const besidePanel = sidePanelOpen && !phone ? "sm:right-[29rem]" : "";

  return (
    <div data-testid="scene-hud" data-layout={phone ? "phone" : "desktop"}>
      {/* A NEO view's card (ticket 18's, unchanged): bottom center, just above the line. */}
      {inNeoView && (
        <div
          className={`pointer-events-none absolute inset-x-3 bottom-[3.5rem] z-10 flex justify-center sm:inset-x-4 sm:bottom-[3rem] ${besidePanel}`}
        >
          <NeoViewHud />
        </div>
      )}
      <DimLine phone={phone} onSelectClosest={onSelectClosest} />
    </div>
  );
}

/**
 * Below Tailwind's `sm` (640 px) the HUD takes its phone layout. Read from
 * `matchMedia`; the server and the first client render use the desktop layout.
 */
const PHONE_LAYOUT_QUERY = "(max-width: 639.98px)";

function subscribePhoneLayout(listener: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mql = window.matchMedia(PHONE_LAYOUT_QUERY);
  mql.addEventListener("change", listener);
  return () => mql.removeEventListener("change", listener);
}

function readPhoneLayout(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia(PHONE_LAYOUT_QUERY).matches
  );
}

export function usePhoneLayout(): boolean {
  return useSyncExternalStore(subscribePhoneLayout, readPhoneLayout, () => false);
}

/** The title card's bottom edge (CSS px from the top), so the HUD starts under it whatever it holds. */
const TITLE_CARD_SELECTOR = "[data-title-card]";
const TITLE_CARD_FALLBACK_BOTTOM = 96;

export function useTitleCardBottom(): number {
  const [bottom, setBottom] = useState(TITLE_CARD_FALLBACK_BOTTOM);
  useEffect(() => {
    const card = document.querySelector(TITLE_CARD_SELECTOR);
    if (!card) return;
    const read = () => setBottom(Math.ceil(card.getBoundingClientRect().bottom));
    read();
    const observer = new ResizeObserver(read);
    observer.observe(card);
    window.addEventListener("resize", read);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", read);
    };
  }, []);
  return bottom;
}
