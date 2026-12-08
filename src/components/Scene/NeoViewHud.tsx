"use client";

import { useEffect, useId, useState, type CSSProperties } from "react";
import { viewFromNeoSentence, WORKED_FROM_NOTE } from "@/lib/scene/copy";
import {
  BACK_TO_EARTH_DESCRIPTION,
  BACK_TO_EARTH_LABEL,
  earthOffScreenSentence,
  earthOnScreenSentence,
  MISS_DISTANCE_LABEL,
  missDistanceValue,
  NEO_PICKER_LABEL,
  NEO_PICKER_PLACEHOLDER,
  NEO_VIEW_KEYS_HINT,
  NEXT_NEO_LABEL,
  PREVIOUS_NEO_LABEL,
  SPEED_LABEL,
  speedValue,
  VIEW_CAPTION_LABEL,
  VIEW_REGION_LABEL,
  VIEW_SHAPE_SPIN_LABEL,
  WHAT_IS_DRAWN_LABEL,
  viewingScaleLine,
  viewingScaleNote,
} from "@/lib/scene/copy.view";
import { CLOSEST_TAG } from "@/lib/scene/copy.tour";
import { earthDirectionFromPose } from "@/lib/scene/neoView";
import { getKnownNeo, neoViewControl } from "@/lib/scene/neoViewControl";
import { sceneStore } from "@/lib/scene/sceneState";
import { tourController } from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import {
  apparentAngularDiameter,
  apparentRatioToFullMoon,
  EARTH_RADII_PER_LUNAR_DISTANCE,
  EARTH_RADIUS_KM,
  LUNAR_DISTANCE_KM,
} from "@/lib/scene/space";
import {
  getTodayStop,
  NEO_VIEW_CARD_BUDGET_PX,
  type CameraTrack,
  type NeoViewStop,
} from "@/lib/scene/track";
import { AT_POSITION_EPSILON } from "@/lib/scene/trackController";
import { useSceneState } from "@/lib/scene/useSceneState";
import { LINE_TEXT } from "./dimLineStyle";

function isEditable(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement && target.type !== "range"))
  );
}

function Tag({ kind }: { kind: "NASA" | "drawn" }) {
  const styles =
    kind === "NASA"
      ? "border-sky-700 bg-sky-950 text-sky-200"
      : "border-slate-600 bg-slate-900 text-slate-200";
  return (
    <span
      className={`ml-1.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${styles}`}
    >
      {kind}
    </span>
  );
}

const BUTTON_CLASS =
  "inline-flex min-h-11 items-center justify-center rounded border border-slate-500 bg-slate-900 px-2 py-1 text-xs sm:px-3 font-medium text-slate-50 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-slate-900 sm:min-h-8";

/** What the HUD knows about a NEO: NASA's numbers when the day is known, else worked from the stop. */
function describeNeo(stop: NeoViewStop) {
  const neo = getKnownNeo(stop.neoId);
  const lunar = neo?.missDistanceLunar ?? stop.neoDistance / EARTH_RADII_PER_LUNAR_DISTANCE;
  const kilometers = neo?.missDistanceKm ?? lunar * LUNAR_DISTANCE_KM;
  return {
    known: neo !== undefined,
    name: neo?.name ?? stop.name,
    lunar,
    kilometers,
    speedKmPerSec: neo?.relativeSpeedKmPerSec ?? null,
    moonRatio: apparentRatioToFullMoon(
      apparentAngularDiameter(EARTH_RADIUS_KM, kilometers)
    ),
  };
}

/**
 * The NEO views' HUD slot (ticket 07). With no view, a small picker that starts one for any NEO of
 * the day (two actions: open it, choose). Beside a NEO: the caption in words, the pill (Miss
 * distance and speed from NASA, "View, shape and spin: drawn"), step buttons and "Back to Earth".
 * It also owns `[` and `]` while a view is open (they step NEOs), and at the Today stop `]` steps
 * into the nearest NEO's view; the track's own `[` and `]` handler never sees those keys then.
 */
export function NeoViewHud({
  tourMode = false,
}: {
  tourMode?: boolean;
} = {}) {
  const { track, neoViewTarget } = useSceneState();
  const pickerId = useId();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key !== "[" && event.key !== "]") return;
      if (isEditable(event.target)) return;
      if (tourInputOwner(tourController.getState().phase, "key-bracket") !== "track") {
        return;
      }
      const state = sceneStore.getState();
      const current = state.track;
      if (!current || current.neoStops.length === 0) return;

      if (state.neoViewTarget !== null) {
        event.stopPropagation();
        neoViewControl.step(event.key === "]" ? "next" : "prev");
        return;
      }
      if (event.key === "]") {
        const today = getTodayStop(current);
        if (state.trackPosition >= today.trackPosition - AT_POSITION_EPSILON) {
          event.stopPropagation();
          neoViewControl.step("next");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, []);

  if (!track || track.neoStops.length === 0) return null;
  const stop = track.neoStops.find((s) => s.neoId === neoViewTarget);

  if (!stop) {
    if (tourMode) return null;
    return (
      // In free exploration's dim line (guided-tour 03): text on the Scene, no box of its own.
      <div className="pointer-events-auto shrink-0">
        <label htmlFor={pickerId} className="sr-only">
          {NEO_PICKER_LABEL}
        </label>
        <select
          id={pickerId}
          data-testid="neo-picker"
          value=""
          onChange={(event) => {
            if (event.target.value) neoViewControl.enter(event.target.value);
          }}
          className={`min-h-11 w-full max-w-[10rem] cursor-pointer rounded bg-transparent px-1 text-[11px] ${LINE_TEXT} hover:!text-white focus-visible:!text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-sky-300 sm:min-h-9 sm:w-auto [&>option]:bg-slate-950 [&>option]:text-slate-100`}
        >
          <option value="">{NEO_PICKER_PLACEHOLDER}</option>
          {track.neoStops.map((s) => {
            const info = describeNeo(s);
            return (
              <option key={s.neoId} value={s.neoId}>
                {info.name}
              </option>
            );
          })}
        </select>
      </div>
    );
  }

  if (tourMode) {
    return <NeoViewCard track={track} stop={stop} tourMode />;
  }

  return (
    <>
      <NeoViewCard track={track} stop={stop} />

      {/* On a phone "Back to Earth" is a pill at the top, clear of the bottom sheet's thumb zone. */}
      <div className="pointer-events-auto fixed right-3 top-[3.5rem] z-20 sm:hidden">
        <button
          type="button"
          data-testid="neo-view-back-top"
          title={BACK_TO_EARTH_DESCRIPTION}
          onClick={() => neoViewControl.backToEarth()}
          className="inline-flex min-h-11 items-center justify-center rounded-full border border-slate-500 bg-slate-950/90 px-4 py-1 text-xs font-medium text-slate-50 backdrop-blur-md hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          {BACK_TO_EARTH_LABEL}
        </button>
      </div>
    </>
  );
}

/**
 * The card beside a NEO (ticket 07, sized and folded in ticket 18). Always shown: the caption, the
 * name, Miss distance and speed with their `NASA` tags, the `drawn` tags, and the step buttons. The
 * longer prose (the Earth sentence, "What is drawn here", the working note) sits behind one toggle,
 * closed at first. Its height is capped at the written budget (`NEO_VIEW_CARD_BUDGET_PX`), so open
 * text scrolls inside the card and never pushes the card's top edge up over the rock. `initialOpen`
 * is for tests.
 */
export function NeoViewCard({
  track,
  stop,
  initialOpen = false,
  tourMode = false,
}: {
  track: CameraTrack;
  stop: NeoViewStop;
  initialOpen?: boolean;
  /** Beat 4 of the guided tour: keeps caption, name/closest, and drawn lines; hides the 4 controls. */
  tourMode?: boolean;
}) {
  const foldId = useId();
  const [open, setOpen] = useState(initialOpen);
  const info = describeNeo(stop);
  const index = track.neoStops.indexOf(stop);
  const isClosest = index === 0;
  const earth = earthDirectionFromPose(stop.pose, track.fovDeg, track.aspect);
  const earthSentence = earth.inFrame
    ? earthOnScreenSentence(earth.degreesOffAxis)
    : earthOffScreenSentence(earth.degreesOffAxis, earth.screenAngleRad);

  return (
      <section
        aria-label={VIEW_REGION_LABEL}
        data-testid="neo-view-hud"
        style={
          {
            "--neo-card-h-phone": `${NEO_VIEW_CARD_BUDGET_PX.phone.cardHeight}px`,
            "--neo-card-h-desktop": `${NEO_VIEW_CARD_BUDGET_PX.desktop.cardHeight}px`,
          } as CSSProperties
        }
        className={`pointer-events-auto w-full max-w-2xl overflow-y-auto rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-100 backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs ${
          tourMode
            ? "max-h-[var(--neo-card-h-phone)] sm:max-h-[var(--neo-card-h-desktop)]"
            : "h-[var(--neo-card-h-phone)] sm:h-[var(--neo-card-h-desktop)]"
        }`}
      >
        {/* Opened, the text comes first: the card has a fixed height, so text placed after the
            facts would open below the visible area, behind the buttons. Here it shows at once
            and the caption and the facts scroll below it. */}
        {open && (
          <div
            id={foldId}
            data-testid="neo-view-fold"
            className="mb-1 space-y-0.5 border-b border-slate-800 pb-1 leading-snug text-slate-200"
          >
            <p data-testid="neo-view-earth-direction">
              {earthSentence}
              {!earth.inFrame && <Tag kind="drawn" />}
            </p>
            <p data-testid="neo-view-drawn-note">{viewingScaleNote(stop.viewingScale)}</p>
            <p data-testid="neo-view-worked-note">
              The distance and the Moon comparison are {WORKED_FROM_NOTE}
            </p>
          </div>
        )}
        <div aria-label={VIEW_CAPTION_LABEL} role="group" aria-live="polite">
          <p
            data-testid="neo-view-caption"
            className="text-xs leading-snug text-slate-50 sm:text-sm"
          >
            {viewFromNeoSentence(info.lunar, info.kilometers, info.moonRatio)}
            {info.known && <Tag kind="NASA" />}
          </p>
        </div>

        <p
          data-testid="neo-view-pill"
          className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 border-t border-slate-800 pt-1 leading-snug text-slate-100"
        >
          <span className="font-medium text-slate-50">{info.name}</span>
          {tourMode && isClosest && (
            <span className="rounded bg-sky-500/20 px-1 py-px text-[10px] font-medium uppercase tracking-wider text-sky-200">
              {CLOSEST_TAG}
            </span>
          )}
          <span>
            {MISS_DISTANCE_LABEL}: {missDistanceValue(info.kilometers)}
            {info.known && <Tag kind="NASA" />}
          </span>
          {info.speedKmPerSec !== null && (
            <span>
              {SPEED_LABEL}: {speedValue(info.speedKmPerSec)}
              <Tag kind="NASA" />
            </span>
          )}
          <span>
            {VIEW_SHAPE_SPIN_LABEL}: <Tag kind="drawn" />
          </span>
          <span data-testid="neo-view-scale">
            {viewingScaleLine(stop.viewingScale)}
            <Tag kind="drawn" />
          </span>
        </p>

        {/* Stays at the card's bottom edge while the card's text scrolls under it, so the toggle
            that closes it and the step buttons are never scrolled out of sight. Hidden in beat 4. */}
        {!tourMode && (
          <div
            data-testid="neo-view-buttons"
            className="sticky -bottom-1.5 -mb-1.5 flex flex-wrap gap-1.5 bg-slate-950 pb-1.5 pt-1 sm:-bottom-2 sm:-mb-2 sm:pb-2"
          >
            <button
              type="button"
              data-testid="neo-view-toggle"
              aria-expanded={open}
              aria-controls={open ? foldId : undefined}
              onClick={() => setOpen((value) => !value)}
              className={BUTTON_CLASS.replace("sm:min-h-8", "sm:min-h-11")}
            >
              {WHAT_IS_DRAWN_LABEL}
            </button>
            <button
              type="button"
              data-testid="neo-view-prev"
              disabled={index <= 0}
              onClick={() => neoViewControl.step("prev")}
              className={BUTTON_CLASS}
            >
              {PREVIOUS_NEO_LABEL}
            </button>
            <button
              type="button"
              data-testid="neo-view-next"
              disabled={index >= track.neoStops.length - 1}
              onClick={() => neoViewControl.step("next")}
              className={BUTTON_CLASS}
            >
              {NEXT_NEO_LABEL}
            </button>
            <button
              type="button"
              data-testid="neo-view-back"
              title={BACK_TO_EARTH_DESCRIPTION}
              onClick={() => neoViewControl.backToEarth()}
              className={`${BUTTON_CLASS} hidden sm:inline-flex`}
            >
              {BACK_TO_EARTH_LABEL}
            </button>
          </div>
        )}
        <p className="sr-only">{NEO_VIEW_KEYS_HINT}</p>
      </section>
  );
}
