import { describe, expect, it } from "vitest";
import {
  EARTH_TARGET,
  MASTER_HUD_PARTS,
  freeExplorationPlaces,
  HOVER_LINGER_MS,
  labelShows,
  lingerHover,
  revealTargetAt,
  tapTarget,
  tappedAfterPick,
  rulerHoldsLine,
  tourVisibility,
} from "@/lib/scene/tourVisibility";

describe("tourVisibility", () => {
  it("hides master HUD, ruler ring labels, Earth label, and NEO labels during beat 1", () => {
    const v = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
      layout: "true",
      layoutLabeled: false,
    });
    expect(v.showTourControls).toBe(true);
    expect(v.showIntroBlock).toBe(true);
    expect(v.showCompressedLabel).toBe(false);
    expect(v.showSceneHud).toBe(false);
    expect(v.neoViewCardMode).toBe("hidden");
    expect(v.showNeoLabels).toBe(false);
    expect(v.showMoonLabel).toBe(false);
    expect(v.showEarthLabel).toBe(false);
    expect(v.showRulerRingLabels).toBe(false);
  });

  it("shows NEO names during beat 2 and shows compressed label when layout is compressed", () => {
    const beat2 = tourVisibility({
      phase: "playing",
      beatId: "pullback",
      labelException: "neo-names",
      layout: "compressed",
      layoutLabeled: true,
    });
    expect(beat2.showTourControls).toBe(true);
    expect(beat2.showIntroBlock).toBe(false);
    expect(beat2.showCompressedLabel).toBe(true);
    expect(beat2.showSceneHud).toBe(false);
    expect(beat2.showNeoLabels).toBe(true);
    expect(beat2.showArrivalLabels).toBe(false);
    // Beat 2's caption names Earth (guided-tour 02): its own label would name it twice.
    expect(beat2.showEarthLabel).toBe(false);
    expect(labelShows(beat2, EARTH_TARGET)).toBe(false);
    expect(beat2.showRulerRingLabels).toBe(false);

    const beat3 = tourVisibility({
      phase: "waiting",
      beatId: "light",
      labelException: "arrival-times",
      layout: "compressed",
      layoutLabeled: true,
    });
    expect(beat3.showTourControls).toBe(true);
    expect(beat3.showCompressedLabel).toBe(true);
    expect(beat3.showSceneHud).toBe(false);
    expect(beat3.showNeoLabels).toBe(false);
    expect(beat3.showArrivalLabels).toBe(true);
    expect(beat3.showRulerRingLabels).toBe(true);

    // Compressed label stays visible while the drawn layout is still tweening out (Spec other 1).
    const tweeningOut = tourVisibility({
      phase: "playing",
      beatId: "rock",
      labelException: "earth-and-moon",
      layout: "true",
      layoutLabeled: false,
      drawnCompressed: true,
    });
    expect(tweeningOut.showCompressedLabel).toBe(true);
  });

  it("on a step back to beat 1 the compressed label stays until the picture is true, and beat 1's block waits for it", () => {
    const stillCompressed = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
      layout: "true",
      layoutLabeled: false,
      drawnCompressed: true,
    });
    expect(stillCompressed.showCompressedLabel).toBe(true);
    expect(stillCompressed.showIntroBlock).toBe(false);
    expect(stillCompressed.showTourControls).toBe(true);

    const nowTrue = tourVisibility({
      phase: "waiting",
      beatId: "intro",
      labelException: "none",
      layout: "true",
      layoutLabeled: false,
      drawnCompressed: false,
    });
    expect(nowTrue.showCompressedLabel).toBe(false);
    expect(nowTrue.showIntroBlock).toBe(true);
  });

  it("shows tour-mode NEO card in beat 4 with Earth and Moon labels allowed", () => {
    const beat4 = tourVisibility({
      phase: "waiting",
      beatId: "rock",
      labelException: "earth-and-moon",
      layout: "true",
      layoutLabeled: false,
    });
    expect(beat4.showTourControls).toBe(true);
    expect(beat4.showCompressedLabel).toBe(false);
    expect(beat4.showSceneHud).toBe(false);
    expect(beat4.neoViewCardMode).toBe("tour");
    expect(beat4.showNeoLabels).toBe(false);
    expect(beat4.showEarthLabel).toBe(true);
    expect(beat4.showMoonLabel).toBe(true);
    expect(beat4.showRulerRingLabels).toBe(false);
  });

});

// Free exploration (guided-tour 03): the HUD verdict. Names hidden until wanted, one dim line,
// numbers summoned.
describe("tourVisibility in ended (free exploration)", () => {
  const ENDED = {
    phase: "ended",
    beatId: null,
    labelException: "none",
    canCompress: true,
    inNeoView: false,
  } as const;

  it("on desktop shows no pill at rest, and a NEO's or Earth's pill only while it is hovered or focused", () => {
    const rest = tourVisibility({ ...ENDED, phone: false });
    expect(rest.revealed).toBeNull();
    expect(labelShows(rest, "neo-a")).toBe(false);
    expect(labelShows(rest, EARTH_TARGET)).toBe(false);

    const hovered = tourVisibility({ ...ENDED, phone: false, reveal: { hovered: "neo-a" } });
    expect(hovered.revealed).toBe("neo-a");
    expect(labelShows(hovered, "neo-a")).toBe(true);
    expect(labelShows(hovered, "neo-b")).toBe(false);
    expect(labelShows(hovered, EARTH_TARGET)).toBe(false);

    const focused = tourVisibility({ ...ENDED, phone: false, reveal: { focused: "neo-b" } });
    expect(focused.revealed).toBe("neo-b");
    expect(labelShows(focused, "neo-b")).toBe(true);

    const earth = tourVisibility({ ...ENDED, phone: false, reveal: { hovered: EARTH_TARGET } });
    expect(earth.revealed).toBe(EARTH_TARGET);
    expect(labelShows(earth, EARTH_TARGET)).toBe(true);
    expect(labelShows(earth, "neo-a")).toBe(false);

    // Keyboard focus wins over the pointer: focus never sits on nothing (fix round 1, T2).
    const both = tourVisibility({
      ...ENDED,
      phone: false,
      reveal: { hovered: "neo-a", focused: "neo-b" },
    });
    expect(both.revealed).toBe("neo-b");
    const phoneBoth = tourVisibility({ ...ENDED, phone: true, reveal: { tapped: "neo-a", focused: "neo-b" } });
    expect(phoneBoth.revealed).toBe("neo-b");

    // A tap stands in for hover only on a phone.
    const tapOnDesktop = tourVisibility({ ...ENDED, phone: false, reveal: { tapped: "neo-a" } });
    expect(tapOnDesktop.revealed).toBeNull();
  });

  it("on a phone shows a pill only after a tap on that object, and a tap elsewhere (no target) hides it", () => {
    const tapped = tourVisibility({ ...ENDED, phone: true, reveal: { tapped: "neo-a" } });
    expect(tapped.revealed).toBe("neo-a");
    expect(labelShows(tapped, "neo-a")).toBe(true);
    expect(labelShows(tapped, "neo-b")).toBe(false);

    const earth = tourVisibility({ ...ENDED, phone: true, reveal: { tapped: EARTH_TARGET } });
    expect(labelShows(earth, EARTH_TARGET)).toBe(true);

    const elsewhere = tourVisibility({ ...ENDED, phone: true, reveal: { tapped: null } });
    expect(elsewhere.revealed).toBeNull();
    expect(labelShows(elsewhere, "neo-a")).toBe(false);
    expect(labelShows(elsewhere, EARTH_TARGET)).toBe(false);

    // A phone has no hover: a stray hover does not reveal.
    const hover = tourVisibility({ ...ENDED, phone: true, reveal: { hovered: "neo-a" } });
    expect(hover.revealed).toBeNull();
    // A keyboard on a phone or tablet still reveals what it focuses.
    const focused = tourVisibility({ ...ENDED, phone: true, reveal: { focused: "neo-a" } });
    expect(focused.revealed).toBe("neo-a");
  });

  it("hides the tour's controls and shows the dim line, with Start the tour again in it, not as its own button", () => {
    const v = tourVisibility({ ...ENDED, phone: false });
    expect(v.showTourControls).toBe(false);
    expect(v.showIntroBlock).toBe(false);
    expect(v.showSceneHud).toBe(true);
    expect(v.showDimLine).toBe(true);
    expect(v.neoViewCardMode).toBe("full");
    // Gates the Scene's own labels still read (the ruler's rings and arrival times, the Moon's).
    expect(v.showRulerRingLabels).toBe(true);
    expect(v.showMoonLabel).toBe(true);
  });

  it("shows the light's arrival labels while the light run holds the line, and at rest only with a revealed NEO (guided-tour 04)", () => {
    // At rest nothing is revealed: no arrival line, so not every pill on screen again.
    expect(tourVisibility({ ...ENDED, phone: false }).showArrivalLabels).toBe(false);
    expect(tourVisibility({ ...ENDED, phone: false, lightRunActive: true }).showArrivalLabels).toBe(true);
    expect(
      tourVisibility({ ...ENDED, phone: false, lightRunActive: true, inNeoView: true }).showArrivalLabels,
    ).toBe(false);
    // The revealed NEO's arrival time shows with its name (RulerLayer asks only for that NEO's).
    expect(tourVisibility({ ...ENDED, phone: false, reveal: { hovered: "neo-a" } }).showArrivalLabels).toBe(true);
    expect(tourVisibility({ ...ENDED, phone: false, reveal: { focused: "neo-a" } }).showArrivalLabels).toBe(true);
    expect(tourVisibility({ ...ENDED, phone: true, reveal: { tapped: "neo-a" } }).showArrivalLabels).toBe(true);
    // Earth has no arrival time; the NEO view shows none.
    expect(tourVisibility({ ...ENDED, phone: false, reveal: { hovered: EARTH_TARGET } }).showArrivalLabels).toBe(false);
    expect(
      tourVisibility({ ...ENDED, phone: false, inNeoView: true, reveal: { hovered: "neo-a" } }).showArrivalLabels,
    ).toBe(false);
  });

  it("holds the line for a light run that runs, or is paused with light time traveled", () => {
    // The tour's light beat leaves the ruler paused at 0 s: that is a rest, not a run.
    expect(rulerHoldsLine({ status: "paused", traveledLightSeconds: 0 })).toBe(false);
    expect(rulerHoldsLine({ status: "idle", traveledLightSeconds: 0 })).toBe(false);
    expect(rulerHoldsLine({ status: "running", traveledLightSeconds: 0 })).toBe(true);
    expect(rulerHoldsLine({ status: "paused", traveledLightSeconds: 3.2 })).toBe(true);
  });

  it("has no dim line while the tour runs", () => {
    for (const beatId of ["intro", "pullback", "light", "rock", "handover"] as const) {
      const v = tourVisibility({
        phase: "playing",
        beatId,
        labelException: "none",
      });
      expect(v.showDimLine, beatId).toBe(false);
      expect(v.revealed, beatId).toBeNull();
    }
  });

  it("shows the distance control only at the overview stops, where true and compressed differ", () => {
    const overview = tourVisibility({ ...ENDED, phone: false, canCompress: true });
    expect(overview.showDistanceControl).toBe(true);

    // The Earth stop: the layout stays true with the control at its fullest.
    const earthStop = tourVisibility({ ...ENDED, phone: false, canCompress: false });
    expect(earthStop.showDistanceControl).toBe(false);
    // The fact the control stood for stays on screen.
    expect(earthStop.showTrueOnlyNote).toBe(true);

    const neoView = tourVisibility({
      ...ENDED,
      phone: false,
      canCompress: false,
      inNeoView: true,
    });
    expect(neoView.showDistanceControl).toBe(false);
    expect(neoView.showTrueOnlyNote).toBe(true);

    expect(overview.showTrueOnlyNote).toBe(false);
  });

  it("shows the light run where it can run: not at a NEO view, not under reduced motion", () => {
    expect(tourVisibility({ ...ENDED, phone: false }).showLightRun).toBe(true);
    expect(
      tourVisibility({ ...ENDED, phone: false, inNeoView: true, canCompress: false }).showLightRun,
    ).toBe(false);
    expect(tourVisibility({ ...ENDED, phone: false, reducedMotion: true }).showLightRun).toBe(
      false,
    );
  });

  it("labels the compressed view whenever it is drawn, with no legend on screen", () => {
    expect(
      tourVisibility({ ...ENDED, phone: false, drawnCompressed: true }).showCompressedLabel,
    ).toBe(true);
    expect(
      tourVisibility({ ...ENDED, phone: true, drawnCompressed: true }).showCompressedLabel,
    ).toBe(true);
    expect(
      tourVisibility({ ...ENDED, phone: false, drawnCompressed: false }).showCompressedLabel,
    ).toBe(false);
  });

  it("offers the NEO view picker only away from a NEO view (the card's own buttons step there)", () => {
    expect(tourVisibility({ ...ENDED, phone: false }).showNeoPicker).toBe(true);
    expect(
      tourVisibility({ ...ENDED, phone: false, inNeoView: true, canCompress: false }).showNeoPicker,
    ).toBe(false);
  });

  it("keeps every HUD part master has reachable: each has a place, none is removed", () => {
    for (const phone of [false, true]) {
      const places = freeExplorationPlaces(phone);
      for (const part of MASTER_HUD_PARTS) {
        const place = places[part];
        expect(place, `${part} (phone=${phone})`).toBeDefined();
        expect(["line", "line-fold", "card", "panel", "list"]).toContain(place);
      }
    }
    // The stops stay on the line at both sizes; on a phone the rest folds, never shrinks.
    expect(freeExplorationPlaces(false).stops).toBe("line");
    expect(freeExplorationPlaces(true).stops).toBe("line");
    expect(freeExplorationPlaces(false).distanceFromEarth).toBe("line-fold");
    expect(freeExplorationPlaces(false).closestToday).toBe("line-fold");
    expect(freeExplorationPlaces(true).restartTour).toBe("line-fold");
    expect(freeExplorationPlaces(false).restartTour).toBe("line");
    expect(freeExplorationPlaces(false).neoViewCard).toBe("card");
    expect(freeExplorationPlaces(false).neosList).toBe("list");
  });
});

describe("lingerHover: a pill stays while the pointer crosses to it", () => {
  it("keeps the last hovered object for a moment after the pointer leaves it, then lets it go", () => {
    let s = lingerHover(null, "neo-a", 1000);
    expect(s.target).toBe("neo-a");
    s = lingerHover(s, null, 1000 + HOVER_LINGER_MS - 1);
    expect(s.target).toBe("neo-a");
    s = lingerHover(s, null, 1000 + HOVER_LINGER_MS + 1);
    expect(s.target).toBeNull();
  });

  it("moves at once to a new object", () => {
    const s = lingerHover(lingerHover(null, "neo-a", 0), "neo-b", 10);
    expect(s.target).toBe("neo-b");
  });
});

describe("tapTarget: what a finished tap reveals on a phone", () => {
  const markers = [{ id: "neo-a", x: 100, y: 100 }];
  it("a tap on the Scene names Earth or nothing (a NEO comes from the Scene's pick); a tap anywhere else (the title card, a stop, More) hides the pill", () => {
    // On a marker, the tap alone names no NEO: the Scene's own pick does (`tappedAfterPick`).
    expect(tapTarget({ onScene: true, at: { x: 101, y: 100 } }, null)).toBeNull();
    expect(tapTarget({ onScene: true, at: { x: 300, y: 300 } }, null)).toBeNull();
    expect(tapTarget({ onScene: false, at: { x: 101, y: 100 } }, null)).toBeNull();
  });
  it("a tap in that NEO's own panel or its backdrop (closing it) keeps the NEO's pill; another NEO's panel does not", () => {
    // The tap on the marker opens the panel over the pill; closing it must leave the name seen.
    const close = { onScene: false, at: { x: 0, y: 0 }, panelOf: "neo-a" };
    expect(tapTarget(close, null, "neo-a")).toBe("neo-a");
    expect(tapTarget(close, null, "neo-b")).toBeNull();
    expect(tapTarget(close, null, null)).toBeNull();
    // The next tap elsewhere hides it.
    expect(tapTarget({ onScene: true, at: { x: 300, y: 300 } }, null, "neo-a")).toBeNull();
  });
  it("a tap on a NEO's own pill keeps that NEO", () => {
    expect(tapTarget({ onScene: false, at: { x: 0, y: 0 }, pill: "neo-a" }, null)).toBe("neo-a");
  });
});

describe("tappedAfterPick: the NEO a tap names is the Scene's own pick (the panel that opened)", () => {
  const touch = (id: string) => ({ id, touch: true });
  it("a scene tap names no NEO by itself; the Scene's pick names it, and closing that NEO's panel keeps it", () => {
    // Two markers close together: the nearest centre is neo-a, but neo-b's hit area is in front.
    const markers = [
      { id: "neo-a", x: 100, y: 100 },
      { id: "neo-b", x: 104, y: 92 },
    ];
    let tapped = tapTarget({ onScene: true, at: { x: 100, y: 100 } }, null);
    expect(tapped).toBeNull();
    tapped = tappedAfterPick(tapped, touch("neo-b"));
    expect(tapped).toBe("neo-b");
    expect(tapTarget({ onScene: false, at: { x: 0, y: 0 }, panelOf: "neo-b" }, null, tapped)).toBe("neo-b");
  });
  it("a drifted tap (one the label layer does not count, the Scene does) still names the NEO whose panel opened", () => {
    // fx-far-1 tapped and its panel closed: its pill is up.
    let tapped: string | null = "fx-far-1";
    // A tap on fx-far-2 that drifts 11 px: no tap for the label layer (nothing to read), but the
    // Scene counts a click and opens fx-far-2's panel.
    tapped = tappedAfterPick(tapped, touch("fx-far-2"));
    expect(tapped).toBe("fx-far-2");
    // Closing fx-far-2's panel keeps fx-far-2's pill.
    expect(tapTarget({ onScene: false, at: { x: 0, y: 0 }, panelOf: "fx-far-2" }, null, tapped)).toBe("fx-far-2");
  });
  it("a selection with no tap behind it (a key, the picker, a mouse) leaves what is tapped alone", () => {
    // A keyboard selection makes no pick at all.
    expect(tappedAfterPick("neo-a", null)).toBe("neo-a");
    expect(tappedAfterPick(null, null)).toBeNull();
    // A mouse click is the desktop's: hover shows its pill, not a tap.
    expect(tappedAfterPick(null, { id: "neo-b", touch: false })).toBeNull();
  });
  it("a scene tap on Earth still names Earth, and on empty space nothing", () => {
    const earth = { x: 640, y: 400, r: 60 };
    expect(tapTarget({ onScene: true, at: { x: 640, y: 400 } }, earth)).toBe(EARTH_TARGET);
    expect(tapTarget({ onScene: true, at: { x: 10, y: 10 } }, earth, "neo-a")).toBeNull();
  });
});

describe("revealTargetAt: what a pointer or a tap is on", () => {
  const markers = [
    { id: "neo-a", x: 100, y: 100 },
    { id: "neo-b", x: 108, y: 100 },
    { id: "neo-c", x: 400, y: 300 },
  ];
  const earthDisc = { x: 640, y: 400, r: 60 };

  it("names the nearest NEO marker within the tap radius (half the 24 px pick target)", () => {
    expect(revealTargetAt({ x: 101, y: 101 }, markers, earthDisc)).toBe("neo-a");
    expect(revealTargetAt({ x: 106, y: 100 }, markers, earthDisc)).toBe("neo-b");
    expect(revealTargetAt({ x: 400, y: 311 }, markers, earthDisc)).toBe("neo-c");
    expect(revealTargetAt({ x: 400, y: 313 }, markers, earthDisc)).toBeNull();
  });

  it("names Earth inside its drawn disc, and a NEO in front of Earth before Earth", () => {
    expect(revealTargetAt({ x: 640, y: 400 }, markers, earthDisc)).toBe(EARTH_TARGET);
    expect(revealTargetAt({ x: 690, y: 400 }, markers, earthDisc)).toBe(EARTH_TARGET);
    expect(revealTargetAt({ x: 702, y: 400 }, markers, earthDisc)).toBeNull();
    expect(
      revealTargetAt({ x: 640, y: 400 }, [{ id: "neo-d", x: 645, y: 402 }], earthDisc),
    ).toBe("neo-d");
  });

  it("gives Earth at least a NEO's hit radius when it is drawn under a pixel", () => {
    const tiny = { x: 195, y: 422, r: 3 };
    expect(revealTargetAt({ x: 205, y: 422 }, [], tiny)).toBe(EARTH_TARGET);
    expect(revealTargetAt({ x: 209, y: 422 }, [], tiny)).toBeNull();
  });

  it("names nothing in empty space, or with no Earth on screen", () => {
    expect(revealTargetAt({ x: 900, y: 50 }, markers, earthDisc)).toBeNull();
    expect(revealTargetAt({ x: 640, y: 400 }, [], null)).toBeNull();
  });
});
