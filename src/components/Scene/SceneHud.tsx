"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { tourController } from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { sceneController } from "@/lib/scene/trackController";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useTourState } from "@/lib/scene/useTourState";
import { DistanceModeControl } from "./DistanceModeControl";
import { NeoViewHud } from "./NeoViewHud";
import { RulerHud } from "./RulerHud";
import SceneLegend from "./SceneLegend";
import { TrackReadout, TrackStops } from "./TrackReadout";

export interface SceneHudProps {
  /**
   * False while a panel or the list is open: Esc then closes that, and is not
   * also a move along the track.
   */
  escapeEnabled: boolean;
  /** The NEO panel or the list is open at the right edge (desktop): the stops move to a bottom row. */
  sidePanelOpen?: boolean;
  /** Opens the closest NEO's panel, from the readout's "Closest today". */
  onSelectClosest?: (closest: ClosestNeo) => void;
}

/**
 * The phone rule: stay, fold or drop, never shrink (ticket 16; the tora-apps
 * clutter research). Every HUD part's verdict at 390 by 844; the layout below
 * follows it. "Fold" is behind a real button with `aria-expanded`; "drop" is
 * off screen and out of the tab order, one tap away.
 *
 * | HUD part                                  | On a phone                                      | One tap away?            |
 * |-------------------------------------------|-------------------------------------------------|--------------------------|
 * | Title card                                | stays (outside the 211 px budget)               | not applicable           |
 * | Readout heading                           | stays                                           | not applicable           |
 * | Distance number (km, lunar distances)     | stays                                           | not applicable           |
 * | Stretch line                              | stays, one line                                 | not applicable           |
 * | Light line                                | dropped                                         | the readout's "More"     |
 * | Stop caption (with its NASA number)       | dropped                                         | the readout's "More"     |
 * | "Closest today: <name>, 0.3 lunar dist."  | stays, one line, a button                       | not applicable           |
 * | Skip                                      | stays while the pull-back runs                  | not applicable           |
 * | Stops                                     | stays, a row of short buttons                   | not applicable           |
 * | Slider                                    | dropped (the stops row and pinch move the view) | the stop buttons         |
 * | Legend                                    | first line stays, the rest folds under "Key"    | the Key button           |
 * | Ruler controls (06)                       | folds under "More", whole, not shrunk           | the readout's "More"     |
 * | Distance control (10)                     | folds under "More", whole; the legend's first   | the readout's "More"     |
 * |                                           | line still says which layout is drawn           |                          |
 * | NEO view picker (07)                      | stays, beside the title card                    | not applicable           |
 * | NEO view card (07, 18)                    | stays, above the readout, at a NEO view         | not applicable           |
 *
 * The ruler and the distance control were "stay" when the ticket was cut; the
 * builder changed them to "fold" (the ticket allows it when a measurement
 * shows it must): staying, the phone HUD measured 459 px at Today against the
 * 211 px budget, and the distance control crossed Earth's disc at the opening.
 * Folded, they stay mounted (the distance control sets the phone's default).
 * The slider was "kept if thin"; it is dropped for the same budget.
 *
 * Desktop shows every row in full, with no More and no Key button.
 */

// A focused control keeps Space for itself (a button, a link, a field).
export const OWN_SPACE_SELECTOR =
  'button, a[href], summary, select, textarea, input:not([type="range"]), [role="button"], [contenteditable="true"]';

export const MODIFIER_ONLY_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

export function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLTextAreaElement ||
      (target instanceof HTMLInputElement && target.type !== "range"))
  );
}

/**
 * The HUD host: mounted once, it places every HUD part (ticket 16) so the
 * center of the Scene, where Earth is, holds nothing. Desktop: the readout
 * top left under the title card, with the ruler and the distance control under
 * it; the stops as a column at the right edge, the NEO picker under them; the
 * legend in the bottom left corner; a NEO view's card bottom center. Phone:
 * the picker beside the title card, and at the bottom the readout (with the
 * stops, and the ruler and distance control folded under its "More") and the
 * legend.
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
  const titleBottom = useTitleCardBottom();
  const { neoViewTarget } = useSceneState();
  const tour = useTourState();
  const visibility = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
  });
  // The Distances control sets the layout the moment it mounts (the session's choice, or the
  // tier's default). The tour's exit eases the layout to that same value, so the control stays
  // out until the exit has landed. The tour's state says so in the very state that ends it:
  // the first render after Skip already leaves the control out.
  const distanceModeReady = !tour.exitSettling;
  const inNeoView = neoViewTarget !== null;
  const belowTitle = { top: `${titleBottom + 8}px` };

  if (!visibility.showSceneHud) {
    return null;
  }

  if (phone) {
    return (
      <div data-testid="scene-hud" data-layout="phone">
        {/* Beside the title card, under the list button (where a NEO view's "Back to Earth" pill goes). */}
        {!inNeoView && (
          // 10 rem holds "View from a NEO…" uncut and keeps it clear of the title card, which
          // reaches up to 100vw - 12.5rem (SceneLoader).
          <div className="pointer-events-none absolute right-3 top-[3.5rem] z-10 flex w-[10rem] flex-col">
            <NeoViewHud />
          </div>
        )}
        <div
          data-testid="hud-bottom"
          className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex flex-col items-stretch gap-1.5"
        >
          {inNeoView && <NeoViewHud />}
          <TrackReadout
            phone
            onSelectClosest={onSelectClosest}
            foldedControls={
              <>
                <RulerHud />
                {distanceModeReady && <DistanceModeControl />}
              </>
            }
          />
          <SceneLegend phone />
        </div>
      </div>
    );
  }

  return (
    <div data-testid="scene-hud" data-layout="desktop">
      {/* Top left, under the title card: the readout, then the Scene-wide controls. */}
      <div
        data-testid="hud-left"
        style={belowTitle}
        className="pointer-events-none absolute left-4 z-10 flex w-64 flex-col items-stretch gap-2"
      >
        <TrackReadout phone={false} onSelectClosest={onSelectClosest} />
        <RulerHud />
        {distanceModeReady && <DistanceModeControl />}
      </div>
      {sidePanelOpen ? (
        // The NEO panel or the list holds the right edge: the stops become a row at the
        // bottom, between the legend and the panel, rather than over Earth in the middle.
        <div
          data-testid="hud-stops"
          className="pointer-events-none absolute bottom-4 left-[22rem] right-[29rem] z-10 flex flex-col items-center gap-2"
        >
          {!inNeoView && <NeoViewHud />}
          <div className="pointer-events-auto w-full max-w-md rounded-lg border border-slate-700/80 bg-slate-950/80 p-1.5 backdrop-blur-md">
            <TrackStops layout="row" />
          </div>
        </div>
      ) : (
        // The right edge, vertically centered, with the NEO picker under the stops.
        <div
          data-testid="hud-stops"
          className="pointer-events-none absolute right-4 top-1/2 z-10 flex w-[12rem] -translate-y-1/2 flex-col items-stretch gap-2"
        >
          <TrackStops layout="column" />
          {!inNeoView && <NeoViewHud />}
        </div>
      )}
      {/* A NEO view's card: bottom center, above the legend's top (the legend is about 152 px
          tall; 11 rem leaves a gap), and inside ticket 18's budget, which keeps the rock above it. */}
      {inNeoView && (
        <div className="pointer-events-none absolute inset-x-4 bottom-[11rem] z-10 flex justify-center">
          <NeoViewHud />
        </div>
      )}
      {/* 20 rem wide keeps its top corner outside a centered disc of 85% of the height
          (the opening Earth once ticket 15 lands) at 1280 by 800 and 1264 by 779. */}
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 w-80 max-w-[calc(100vw-2rem)]">
        <SceneLegend phone={false} />
      </div>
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
