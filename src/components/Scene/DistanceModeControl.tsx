"use client";

import { LINE_TEXT } from "./dimLineStyle";
import { useEffect, useId, useRef, useState } from "react";
import {
  DISTANCE_CONTROL_COMPRESSED_LABEL,
  DISTANCE_CONTROL_LABEL,
  DISTANCE_CONTROL_TRUE_LABEL,
} from "@/lib/scene/copy";
import {
  COMPRESSED_CONTROL_NOTE,
  modeAnnouncement,
  TRUE_ONLY_CONTROL_NOTE,
} from "@/lib/scene/copy.mode";
import {
  defaultDistanceMode,
  effectiveLayout,
  shownDistanceMode,
} from "@/lib/scene/compressedFit";
import {
  readModeChoice,
  stepDistanceMode,
  writeModeChoice,
} from "@/lib/scene/distanceMode";
import { browserSessionStorage } from "@/lib/scene/opening";
import { sceneStore } from "@/lib/scene/sceneState";
import { useSceneState } from "@/lib/scene/useSceneState";
import { useSceneTier } from "@/lib/scene/useSceneTier";

type Choice = 0 | 1;

/**
 * "Distances: True | Compressed" (ticket 10). A labeled radio group, native
 * radios so the arrow keys work. The visitor's choice is kept for the session;
 * until they choose, the phone tier opens compressed and the desktop tier true.
 * The Scene state's `distanceMode` is animated toward the choice here (at once
 * under reduced motion); the Scene reads it from there.
 *
 * What is lit is what is drawn (ticket 18): the layout the legend and the readout
 * read (`effectiveLayout`), not the remembered choice. Where the picture cannot be
 * compressed (every NEO view, the Earth stop) True is lit, Compressed is off and a
 * note says why; the remembered choice waits for the overview.
 *
 * Where it sits (guided-tour 03): as text in free exploration's dim line, with no box of its
 * own. The line hides it where it does not apply and shows the note there in its place; it
 * stays mounted throughout, since it holds the session's choice and moves the layout.
 */
export function DistanceModeControl() {
  const { track, trackPosition, distanceMode, neoViewTarget } = useSceneState();
  const tier = useSceneTier();
  const nameId = useId();
  const hintId = useId();

  // The target the parameter moves toward, and whether the visitor chose it.
  const [target, setTarget] = useState<Choice>(0);
  const chosenRef = useRef(false);
  const [announcement, setAnnouncement] = useState("");
  const reducedMotion = tier.reducedMotion;

  // First read: the session's choice, else the tier's default. Set with no
  // animation: the page opens in its mode.
  const openedRef = useRef(false);
  useEffect(() => {
    if (openedRef.current) return;
    openedRef.current = true;
    const saved = readModeChoice(browserSessionStorage());
    const initial: Choice = saved ?? defaultDistanceMode(tier);
    chosenRef.current = saved !== null;
    setTarget(initial);
    sceneStore.setDistanceMode(initial);
    // The tier is read once here; a later change is the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Until the visitor chooses, the default follows the tier (a window resized
  // across the phone width, a rotated phone).
  const phone = tier.phone;
  useEffect(() => {
    if (!openedRef.current || chosenRef.current) return;
    setTarget(defaultDistanceMode({ phone, reducedMotion: false }));
  }, [phone]);

  // Move the parameter toward the target, frame by frame.
  useEffect(() => {
    let frame = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      const current = sceneStore.getState().distanceMode;
      const delta = last === null ? 0 : (now - last) / 1000;
      last = now;
      const next = stepDistanceMode(current, target, delta, {
        reducedMotion,
      });
      if (next !== current) sceneStore.setDistanceMode(next);
      if (next !== target) frame = requestAnimationFrame(tick);
    };
    if (sceneStore.getState().distanceMode !== target) {
      frame = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(frame);
  }, [target, reducedMotion]);

  if (!track) return null;

  const choose = (choice: Choice) => {
    chosenRef.current = true;
    writeModeChoice(browserSessionStorage(), choice);
    setTarget(choice);
    setAnnouncement(modeAnnouncement(choice));
  };

  const drawn = shownDistanceMode(
    effectiveLayout(track, trackPosition, distanceMode, neoViewTarget),
  );
  // Compression applies nowhere the layout stays 0 even with the control at its fullest.
  const canCompress =
    effectiveLayout(track, trackPosition, 1, neoViewTarget) > 0;

  const option = (choice: Choice, label: string) => {
    const id = `${nameId}-${choice}`;
    const checked = drawn === choice;
    const disabled = choice === 1 && !canCompress;
    return (
      <span key={choice} className="relative">
        <input
          id={id}
          type="radio"
          name={nameId}
          value={choice}
          checked={checked}
          disabled={disabled}
          onChange={() => choose(choice)}
          data-testid={`distance-mode-${choice === 0 ? "true" : "compressed"}`}
          className="peer sr-only"
        />
        <label
          htmlFor={id}
          className={`flex min-h-11 items-center rounded px-1.5 text-[11px] leading-tight peer-focus-visible:text-white peer-focus-visible:outline-none peer-focus-visible:ring-1 peer-focus-visible:ring-sky-300 sm:min-h-9 ${
            checked
              ? "cursor-pointer text-sky-200 underline decoration-sky-500/70 underline-offset-4"
              : disabled
                ? "cursor-default text-slate-500"
                : `cursor-pointer ${LINE_TEXT} hover:!text-white`
          }`}
        >
          {label}
        </label>
      </span>
    );
  };

  return (
    <fieldset
      data-testid="distance-mode-control"
      aria-describedby={hintId}
      className="pointer-events-auto flex min-w-0 items-center gap-0.5 text-[11px]"
    >
      <legend className="sr-only">{DISTANCE_CONTROL_LABEL}</legend>
      <span aria-hidden="true" className={`px-1 ${LINE_TEXT}`}>
        {DISTANCE_CONTROL_LABEL}:
      </span>
      {option(0, DISTANCE_CONTROL_TRUE_LABEL)}
      {option(1, DISTANCE_CONTROL_COMPRESSED_LABEL)}
      {canCompress ? (
        <span id={hintId} className="sr-only">
          {COMPRESSED_CONTROL_NOTE}
        </span>
      ) : (
        <span
          id={hintId}
          data-testid="distance-mode-note"
          className={`basis-full px-1 pb-0.5 text-center text-[11px] leading-tight ${LINE_TEXT} sm:basis-auto sm:pb-0`}
        >
          {TRUE_ONLY_CONTROL_NOTE}
        </span>
      )}
      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </fieldset>
  );
}
