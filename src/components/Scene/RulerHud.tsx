"use client";

import { useEffect } from "react";
import {
  DAY_PACE_NOTE,
  PAUSE_LABEL,
  PLAY_LABEL,
  RATE_GROUP_LABEL,
  RULER_REGION_LABEL,
  clockLine,
  rateLabel,
} from "@/lib/scene/copy.ruler";
import { dayPaceMultiple, rulerRates } from "@/lib/scene/ruler";
import { nextArrivalWords, rulerController } from "@/lib/scene/rulerController";
import { tourController } from "@/lib/scene/tourController";
import { tourInputOwner } from "@/lib/scene/tourInput";
import { useRulerState } from "@/lib/scene/useRulerState";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useSceneTier } from "@/lib/scene/useSceneTier";

const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "Tab"]);
const OWN_SPACE_SELECTOR =
  'button, a[href], summary, select, textarea, input:not([type="range"]), [role="button"], [contenteditable="true"]';

function inRuler(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest("[data-ruler]") !== null;
}

/**
 * The ruler's controls: Play and Pause, the rate presets, the clock. Any key,
 * press or wheel turn outside the controls stops the ruler and then acts on
 * its own meaning (spec Slice 10, rule 1); Space pauses and resumes it once it
 * has started. Under reduced motion there are no controls and nothing travels
 * on its own; once the tour has ended the dim line offers no Light speed then,
 * and the light times stay hidden at rest like every other label.
 */
export function RulerHud() {
  const { reducedMotion } = useSceneTier();
  const ruler = useRulerState();
  const { track, neoViewTarget } = useSceneState();

  useEffect(() => {
    rulerController.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (tourInputOwner(tourController.getState().phase, "key-space") !== "track") {
        return;
      }
      if (rulerController.getState().status === "idle") return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (MODIFIER_KEYS.has(event.key)) return;
      // A ruler button keeps its own Space and Enter; any other key still stops the run.
      if (inRuler(event.target) && (event.key === " " || event.key === "Enter")) {
        return;
      }
      if (event.key === " ") {
        const target = event.target;
        if (target instanceof Element && target.closest(OWN_SPACE_SELECTOR)) {
          rulerController.stop();
          return;
        }
        event.preventDefault();
        event.stopImmediatePropagation(); // not also "play the pull-back"
        rulerController.toggle();
        return;
      }
      rulerController.stop();
    };
    const stopOnPress = (event: Event) => {
      if (tourController.getState().phase !== "ended") return;
      if (inRuler(event.target)) return;
      rulerController.stop();
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", stopOnPress, true);
    window.addEventListener("wheel", stopOnPress, { capture: true, passive: true });
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", stopOnPress, true);
      window.removeEventListener("wheel", stopOnPress, true);
    };
  }, []);

  if (reducedMotion || !track || neoViewTarget !== null) return null;

  const today = track.trackStops.find((stop) => stop.kind === "today");
  const dayMultiple = today ? dayPaceMultiple(today.distance) : null;
  const rates = rulerRates(dayMultiple ?? 20);
  const running = ruler.status === "running";
  const nextArrival = nextArrivalWords(ruler, track.neoStops);

  return (
    <section
      aria-label={RULER_REGION_LABEL}
      data-ruler=""
      data-testid="ruler-hud"
      className="pointer-events-auto w-full max-w-xl rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 backdrop-blur-md sm:px-4"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-testid="ruler-play"
          aria-pressed={running}
          onClick={() => {
            if (running) rulerController.pause();
            else if (ruler.status === "paused") rulerController.toggle();
            else rulerController.play();
          }}
          className="min-h-11 rounded border border-sky-400 bg-sky-950 px-3 py-1 font-medium text-sky-100 hover:bg-sky-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
        >
          {running ? PAUSE_LABEL : PLAY_LABEL}
        </button>
        <div role="group" aria-label={RATE_GROUP_LABEL} className="flex flex-wrap gap-1.5">
          {rates.map((rate) => {
            const selected = rate === ruler.multiple;
            const isDay = dayMultiple !== null && rate === dayMultiple;
            return (
              <button
                key={rate}
                type="button"
                data-testid={`ruler-rate-${rate}`}
                aria-pressed={selected}
                aria-label={isDay ? `${rateLabel(rate)}, ${DAY_PACE_NOTE}` : rateLabel(rate)}
                title={isDay ? DAY_PACE_NOTE : undefined}
                onClick={() => rulerController.setMultiple(rate)}
                className={`min-h-11 min-w-11 rounded border px-2.5 py-1 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${
                  selected
                    ? "border-sky-400 bg-sky-950 text-sky-100"
                    : "border-slate-600 bg-slate-900 text-slate-100 hover:bg-slate-800"
                }`}
              >
                {rate.toLocaleString("en-US")}x
              </button>
            );
          })}
        </div>
      </div>
      <p data-testid="ruler-clock" className="mt-1.5 leading-snug text-slate-200">
        {clockLine(ruler.multiple, ruler.traveledLightSeconds)}
        {nextArrival && (
          <span data-testid="ruler-next-arrival" className="block tabular-nums">
            {nextArrival}
          </span>
        )}
      </p>
    </section>
  );
}
