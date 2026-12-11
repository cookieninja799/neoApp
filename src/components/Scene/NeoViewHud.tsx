"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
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
  CAPTION_MORE_LABEL,
  classificationLine,
  DISC_EARTH_LABEL,
  DISC_MOON_LABEL,
  NASA_WATCH_LABEL,
  NASA_WATCH_URL,
  passLine,
  PHA_BADGE_LABEL,
  twoDiscsDescription,
} from "@/lib/scene/copy.tourRock";
import { TWO_DISCS_LARGER_PX, twoDiscSizes } from "@/lib/scene/neoView";
import {
  getTodayStop,
  neoViewCaptionCss,
  type CameraTrack,
  type NeoViewCaptionSide,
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
    isPotentiallyHazardous: neo?.isPotentiallyHazardous ?? false,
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
    return (
      <NeoViewCaptionFrame side={stop.layout.captionSide}>
        <NeoViewCard track={track} stop={stop} tourMode />
      </NeoViewCaptionFrame>
    );
  }

  return (
    <>
      <NeoViewCaptionFrame side={stop.layout.captionSide}>
        <NeoViewCard track={track} stop={stop} />
      </NeoViewCaptionFrame>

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

const subscribeNever = () => () => {};

/**
 * Where the caption sits at a NEO view (guided tour 05): beside the rock, in the box the pose kept
 * clear (`NEO_VIEW_CAPTION_LAYOUT`, the same numbers the pose is solved against). On a desktop a
 * column on the left or right, the card centered in it beside the rock; on a phone the bottom
 * edge. Rendered into `document.body` once on the client, so the HUDs' bottom-center wrappers
 * (`SceneHud`, `TourHud`) do not hold it; on the server, in place.
 */
export function NeoViewCaptionFrame({
  side,
  children,
}: {
  side: NeoViewCaptionSide;
  children: ReactNode;
}) {
  const onClient = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false
  );
  // z-10: under the list of today's NEOs (z-20) and the NEO panel (z-30), which open over it.
  const frame = (
    <div
      data-testid="neo-view-caption-frame"
      data-caption-side={side}
      style={neoViewCaptionCss(side) as CSSProperties}
      className={`pointer-events-none fixed z-10 flex flex-col ${
        side === "bottom" ? "justify-end" : "justify-center"
      }`}
    >
      {children}
    </div>
  );
  return onClient ? createPortal(frame, document.body) : frame;
}

/**
 * Prototype C's two-disc picture: the full Moon as seen from Earth beside Earth as seen from here,
 * at their true ratio (audit row 6). The larger is a fixed size, the smaller exactly the ratio of
 * it; one under 2 px gets a thin ring so it can be found. Read as one image with a text equivalent.
 */
export function TwoDiscs({ moonRatio }: { moonRatio: number }) {
  const desktop = twoDiscSizes(moonRatio, TWO_DISCS_LARGER_PX.desktop);
  const phone = twoDiscSizes(moonRatio, TWO_DISCS_LARGER_PX.phone);
  const discs = {
    moon: {
      label: DISC_MOON_LABEL,
      color: "bg-slate-200",
      phone: { px: phone.moonPx, ring: phone.moonNeedsRing },
      desktop: { px: desktop.moonPx, ring: desktop.moonNeedsRing },
    },
    earth: {
      label: DISC_EARTH_LABEL,
      color: "bg-sky-400",
      phone: { px: phone.earthPx, ring: phone.earthNeedsRing },
      desktop: { px: desktop.earthPx, ring: desktop.earthNeedsRing },
    },
  } as const;
  const disc = (kind: keyof typeof discs) => {
    const d = discs[kind];
    // The ring follows each size's own disc: on a phone a disc can be under 2 px where it is not on a desktop.
    const ringed = d.phone.ring || d.desktop.ring;
    return (
      <span className="flex flex-col items-center gap-1">
        <span className="relative flex h-7 w-7 items-center justify-center sm:h-10 sm:w-10">
          {ringed && (
            <span
              data-testid={`neo-view-disc-${kind}-ring`}
              className={`absolute h-3 w-3 rounded-full border border-slate-400/70 ${
                d.phone.ring ? "block" : "hidden"
              } ${d.desktop.ring ? "sm:block" : "sm:hidden"}`}
            />
          )}
          <span
            data-testid={`neo-view-disc-${kind}`}
            className={`block rounded-full ${d.color} h-[var(--d-phone)] w-[var(--d-phone)] sm:h-[var(--d-desktop)] sm:w-[var(--d-desktop)]`}
            style={
              {
                "--d-phone": `${d.phone.px}px`,
                "--d-desktop": `${d.desktop.px}px`,
              } as CSSProperties
            }
          />
        </span>
        <span className="text-[10px] leading-tight text-slate-300">{d.label}</span>
      </span>
    );
  };
  return (
    <div
      role="img"
      aria-label={twoDiscsDescription(moonRatio)}
      data-testid="neo-view-two-discs"
      className="mt-1.5 flex items-end gap-4"
    >
      <span aria-hidden="true" className="contents">
        {disc("moon")}
        {disc("earth")}
      </span>
    </div>
  );
}

/**
 * The caption beside a NEO (ticket 07, folded in ticket 18, moved beside the rock in guided tour
 * 05). Always shown: 07's sentence, the two discs, the drawn line, the name, Miss distance and speed
 * with their `NASA` tags, how far it passes against the Moon's distance, NASA's classification, and
 * the link out; outside the tour, the step buttons. The Earth sentence and the working note sit
 * behind one toggle, closed at first. Its height is capped by the caption's box, so open text
 * scrolls inside it and never runs over the rock. `initialOpen` is for tests.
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

  // The scroll cue (the user, 2026-12-11: "keep the rock at half, a scroll cue is fine"): measured
  // on the client whenever the card's size or content changes, and on each scroll.
  const cardRef = useRef<HTMLElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const measure = () => setMoreBelow(captionHasMoreBelow(card));
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(card);
    for (const child of Array.from(card.children)) observer?.observe(child);
    return () => observer?.disconnect();
  }, [open, stop]);

  return (
      <section
        ref={cardRef}
        onScroll={(event) => setMoreBelow(captionHasMoreBelow(event.currentTarget))}
        aria-label={VIEW_REGION_LABEL}
        data-testid="neo-view-hud"
        data-caption-side={stop.layout.captionSide}
        className="pointer-events-auto max-h-full w-full overflow-y-auto rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-1.5 text-[11px] text-slate-100 backdrop-blur-md sm:px-4 sm:py-2 sm:text-xs"
      >
        {/* Opened, the text comes first: the card's height is capped, so text placed after the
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
          <TwoDiscs moonRatio={info.moonRatio} />
          <p data-testid="neo-view-drawn-note" className="mt-1 leading-snug text-slate-300">
            {viewingScaleNote(stop.viewingScale)}
            <Tag kind="drawn" />
          </p>
        </div>

        <div
          data-testid="neo-view-context"
          className="mt-1 space-y-0.5 border-t border-slate-800 pt-1 leading-snug text-slate-100"
        >
          <p data-testid="neo-view-pass-line">{passLine(info.lunar)}</p>
          <p data-testid="neo-view-classification">
            {info.isPotentiallyHazardous && (
              <span
                data-testid="neo-view-pha-badge"
                className="mr-1.5 inline-flex items-center rounded border border-amber-500/70 bg-amber-950 px-1.5 py-px text-[10px] font-medium text-amber-200"
              >
                {PHA_BADGE_LABEL}
              </span>
            )}
            {classificationLine(info.isPotentiallyHazardous)}
          </p>
          <p>
            <a
              data-testid="neo-view-nasa-link"
              href={NASA_WATCH_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-300 underline underline-offset-2 hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {NASA_WATCH_LABEL}
            </a>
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
        {/* Seen only: a screen reader reads the whole caption, scrolled or not. */}
        <div
          data-testid="neo-view-caption-more"
          hidden={!moreBelow}
          aria-hidden="true"
          className="pointer-events-none sticky -bottom-1.5 -mx-3 mt-1 bg-gradient-to-t from-slate-950 via-slate-950/95 to-transparent px-3 pb-1 pt-3 text-center text-[10px] font-medium text-sky-200 sm:-bottom-2 sm:-mx-4"
        >
          <span>{CAPTION_MORE_LABEL}</span> <span>↓</span>
        </div>
      </section>
  );
}

/** Whether more of a scrolled box is below its visible part (a 2 px slack for rounding). */
export function captionHasMoreBelow(box: {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}): boolean {
  return box.scrollHeight - box.scrollTop - box.clientHeight > 2;
}
