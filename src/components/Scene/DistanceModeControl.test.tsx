import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DistanceModeControl } from "@/components/Scene/DistanceModeControl";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import { COMPRESSED_LEGEND } from "@/lib/scene/copy";
import { legendLineFor, TRUE_ONLY_CONTROL_NOTE } from "@/lib/scene/copy.mode";
import { INITIAL_SCENE_STATE, type SceneState } from "@/lib/scene/sceneState";
import { mapNeosToSpace } from "@/lib/scene/space";
import { CLOSE_PASS_DAY, FAR_DAY } from "@/lib/scene/space.fixtures";
import { createCameraTrack, getTodayStop, type CameraTrack } from "@/lib/scene/track";
import { toTrackInput } from "@/lib/scene/trackAdapter";

// The control reads the Scene state with a hook whose server snapshot is the initial state, so a
// test that needs a track and a view supplies the state here.
let sceneState: SceneState = INITIAL_SCENE_STATE;
vi.mock("@/lib/scene/useSceneState", () => ({
  useSceneState: () => sceneState,
}));

const VIEWPORTS = [
  { label: "phone 390 by 844", aspect: 390 / 844 },
  { label: "desktop 1280 by 800", aspect: 1280 / 800 },
];
const DAYS = [
  { label: "far day", neos: FAR_DAY },
  { label: "close-pass day", neos: CLOSE_PASS_DAY },
];

function trackFor(neos: typeof FAR_DAY, aspect: number): CameraTrack {
  return createCameraTrack(toTrackInput(mapNeosToSpace(neos), aspect));
}

function show(patch: Partial<SceneState>): void {
  sceneState = { ...INITIAL_SCENE_STATE, ...patch };
}

function markup(): string {
  return renderToStaticMarkup(<DistanceModeControl />).replaceAll("&#x27;", "'");
}

/** The `<input>` tag of one option, so a test reads its `checked` and `disabled` attributes. */
function optionTag(html: string, which: "true" | "compressed"): string {
  const match = html.match(
    new RegExp(`<input[^>]*data-testid="distance-mode-${which}"[^>]*>`),
  );
  if (!match) throw new Error(`no ${which} option in the control`);
  return match[0];
}

const isChecked = (tag: string) => /\schecked(=|\s|\/|>)/.test(tag);
const isDisabled = (tag: string) => /\sdisabled(=|\s|\/|>)/.test(tag);

beforeEach(() => {
  sceneState = INITIAL_SCENE_STATE;
});

describe("the Distances control shows what is drawn", () => {
  const track = trackFor(FAR_DAY, 390 / 844);
  const neoId = track.neoStops[0].neoId;
  const earth = track.trackStops.find((s) => s.kind === "earth")!;
  const today = getTodayStop(track);

  it("at a NEO view with distanceMode 1: True lit, Compressed off and disabled, the note said", () => {
    show({ track, distanceMode: 1, neoViewTarget: neoId, trackPosition: today.trackPosition });
    const html = markup();
    expect(isChecked(optionTag(html, "true"))).toBe(true);
    expect(isChecked(optionTag(html, "compressed"))).toBe(false);
    expect(isDisabled(optionTag(html, "compressed"))).toBe(true);
    expect(isDisabled(optionTag(html, "true"))).toBe(false);
    expect(html).toContain(TRUE_ONLY_CONTROL_NOTE);
  });

  it("at the Earth stop with distanceMode 1: the same", () => {
    show({ track, distanceMode: 1, neoViewTarget: null, trackPosition: earth.trackPosition });
    const html = markup();
    expect(isChecked(optionTag(html, "true"))).toBe(true);
    expect(isChecked(optionTag(html, "compressed"))).toBe(false);
    expect(isDisabled(optionTag(html, "compressed"))).toBe(true);
    expect(html).toContain(TRUE_ONLY_CONTROL_NOTE);
  });

  it("at the Today stop with distanceMode 1: Compressed lit and both options work", () => {
    show({ track, distanceMode: 1, neoViewTarget: null, trackPosition: today.trackPosition });
    const html = markup();
    expect(isChecked(optionTag(html, "compressed"))).toBe(true);
    expect(isChecked(optionTag(html, "true"))).toBe(false);
    expect(isDisabled(optionTag(html, "compressed"))).toBe(false);
    expect(isDisabled(optionTag(html, "true"))).toBe(false);
    expect(html).not.toContain(TRUE_ONLY_CONTROL_NOTE);
  });

  it("at the Today stop with distanceMode 0: True lit and both options work", () => {
    show({ track, distanceMode: 0, neoViewTarget: null, trackPosition: today.trackPosition });
    const html = markup();
    expect(isChecked(optionTag(html, "true"))).toBe(true);
    expect(isDisabled(optionTag(html, "compressed"))).toBe(false);
  });

  it("lets the screen reader hear the same note: it is the control's description", () => {
    show({ track, distanceMode: 1, neoViewTarget: neoId, trackPosition: today.trackPosition });
    const html = markup();
    const describedBy = html.match(/aria-describedby="([^"]+)"/)?.[1];
    expect(describedBy).toBeTruthy();
    const noteStart = html.indexOf(`id="${describedBy}"`);
    expect(noteStart).toBeGreaterThan(-1);
    // The element's own text, after its start tag (its class list is long).
    const noteText = html.slice(html.indexOf(">", noteStart) + 1, html.indexOf("</", noteStart));
    expect(noteText).toContain(TRUE_ONLY_CONTROL_NOTE);
  });
});

describe("the lit option and the legend name the same picture", () => {
  it("agrees at every stop of both fixture days at both sizes, and at every NEO view", () => {
    for (const { label: dayLabel, neos } of DAYS) {
      for (const { label: sizeLabel, aspect } of VIEWPORTS) {
        const track = trackFor(neos, aspect);
        // distanceMode 1 is the case that can disagree (the phone's default).
        for (const distanceMode of [0, 1]) {
          for (const stop of track.trackStops) {
            const where = `${dayLabel} ${sizeLabel} ${stop.kind} mode ${distanceMode}`;
            show({
              track,
              distanceMode,
              neoViewTarget: null,
              trackPosition: stop.trackPosition,
            });
            const layout = effectiveLayout(track, stop.trackPosition, distanceMode, null);
            const legendSaysCompressed = legendLineFor(layout) === COMPRESSED_LEGEND;
            const html = markup();
            expect(isChecked(optionTag(html, "compressed")), where).toBe(legendSaysCompressed);
            expect(isChecked(optionTag(html, "true")), where).toBe(!legendSaysCompressed);
          }
          for (const neoStop of track.neoStops) {
            const where = `${dayLabel} ${sizeLabel} NEO view ${neoStop.neoId} mode ${distanceMode}`;
            const today = getTodayStop(track);
            show({
              track,
              distanceMode,
              neoViewTarget: neoStop.neoId,
              trackPosition: today.trackPosition,
            });
            const layout = effectiveLayout(track, today.trackPosition, distanceMode, neoStop.neoId);
            const legendSaysCompressed = legendLineFor(layout) === COMPRESSED_LEGEND;
            const html = markup();
            expect(legendSaysCompressed, where).toBe(false);
            expect(isChecked(optionTag(html, "compressed")), where).toBe(false);
            expect(isChecked(optionTag(html, "true")), where).toBe(true);
          }
        }
      }
    }
  });
});
