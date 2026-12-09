import { beforeEach, describe, expect, it } from "vitest";
import { FAR_DAY } from "@/lib/scene/space.fixtures";
import {
  AUTO_STEP_DELAY_SEC,
  SCROLL_DEBOUNCE_SEC,
  createTourController,
  type TourController,
} from "@/lib/scene/tourController";
import { planTour } from "@/lib/scene/tourPlan";

const DESKTOP = { width: 1280, height: 800 };

function makePlan(reducedMotion = false, neos = FAR_DAY) {
  return planTour({ neos, phone: false, reducedMotion, viewport: DESKTOP });
}

let clockMs = 1000;
let controller: TourController;

beforeEach(() => {
  clockMs = 1000;
  controller = createTourController(makePlan(), () => clockMs);
});

describe("tourController basics", () => {
  it("starts on beat 1 in waiting state", () => {
    const s = controller.getState();
    expect(s.beatIndex).toBe(0);
    expect(s.beat?.id).toBe("intro");
    expect(s.phase).toBe("waiting");
  });

  it("moves one beat on stepForward and finishes timed beats in waiting (never leaving waiting on tick)", () => {
    controller.stepForward();
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");

    controller.tick(6);
    expect(controller.getState().phase).toBe("playing");

    controller.tick(6);
    expect(controller.getState().phase).toBe("waiting");
    expect(controller.getState().beat?.id).toBe("pullback");

    // Further ticks never leave waiting on beat 2+
    controller.tick(30);
    expect(controller.getState().phase).toBe("waiting");
    expect(controller.getState().beat?.id).toBe("pullback");
  });

  it("a flick whose tail is handled late (the page stalled) is still one step: the events' own times count", () => {
    let eventMs = clockMs;
    controller.stepForward("scroll", eventMs);
    expect(controller.getState().beat?.id).toBe("pullback");
    // The finger kept moving, an event every 16 ms, while the page was stalled for 4 s...
    clockMs += 4000;
    // ...and the queued events are all handled after the stall.
    for (let i = 0; i < 30; i += 1) {
      eventMs += 16;
      controller.stepForward("scroll", eventMs);
    }
    expect(controller.getState().beat?.id).toBe("pullback");
    // A new gesture, 0.5 s after the flick's last event, steps again.
    controller.stepForward("scroll", eventMs + 500);
    expect(controller.getState().beat?.id).toBe("light");
  });

  it("debounces a burst of scroll events into one step", () => {
    controller.stepForward("scroll");
    expect(controller.getState().beat?.id).toBe("pullback");

    // Rapid wheel burst within 0.4 s
    for (let i = 0; i < 8; i++) {
      clockMs += 50;
      controller.stepForward("scroll");
    }
    expect(controller.getState().beat?.id).toBe("pullback");

    // Stillness for >= SCROLL_DEBOUNCE_SEC allows the next step
    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 10;
    controller.stepForward("scroll");
    expect(controller.getState().beat?.id).toBe("light");
  });

  it("moves on at once when stepForward arrives during a playing beat", () => {
    controller.stepForward();
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");

    controller.tick(2);
    controller.stepForward();
    expect(controller.getState().beat?.id).toBe("light");
    expect(controller.getState().phase).toBe("playing");
    expect(controller.getState().beatElapsedSec).toBe(0);
  });

  it("stepBack replays the previous beat from its start and does nothing at beat 1", () => {
    controller.stepBack();
    expect(controller.getState().beatIndex).toBe(0);
    expect(controller.getState().phase).toBe("waiting");

    controller.stepForward(); // beat 2
    controller.tick(12); // beat 2 waiting
    controller.stepForward(); // beat 3
    controller.stepBack(); // back to beat 2, replays from start
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");
    expect(controller.getState().beatElapsedSec).toBe(0);
  });

  it("ends in ended when beat 5 finishes its timed part", () => {
    controller.stepForward(); // beat 2
    controller.stepForward(); // beat 3
    controller.stepForward(); // beat 4
    controller.stepForward(); // beat 5 (handover)
    expect(controller.getState().beat?.id).toBe("handover");
    expect(controller.getState().phase).toBe("playing");

    controller.tick(5);
    expect(controller.getState().phase).toBe("ended");
    expect(controller.getState().beat).toBeNull();
  });

  it("skip reaches ended from every state and restart returns to beat 1", () => {
    // From waiting (beat 1)
    controller.skip();
    expect(controller.getState().phase).toBe("ended");

    // Restart returns to beat 1
    controller.restart();
    expect(controller.getState().phase).toBe("waiting");
    expect(controller.getState().beat?.id).toBe("intro");

    // From playing (beat 2)
    controller.stepForward();
    expect(controller.getState().phase).toBe("playing");
    controller.skip();
    expect(controller.getState().phase).toBe("ended");

    // From held
    controller.restart();
    controller.stepForward();
    controller.panelOpened();
    expect(controller.getState().phase).toBe("held");
    controller.skip();
    expect(controller.getState().phase).toBe("ended");
  });

  it("holds on panelOpened and resumes where it was on panelClosed", () => {
    controller.stepForward(); // beat 2 playing
    controller.tick(3);
    controller.panelOpened();
    expect(controller.getState().phase).toBe("held");

    // Ticks do not advance while held
    controller.tick(20);
    expect(controller.getState().beatElapsedSec).toBe(3);

    controller.panelClosed();
    expect(controller.getState().phase).toBe("playing");
    expect(controller.getState().beatElapsedSec).toBe(3);

    controller.tick(9);
    expect(controller.getState().phase).toBe("waiting");
  });

  it("under reduced motion every beat is immediate (0 timed duration) and beat 5 ends at once", () => {
    const reduced = createTourController(makePlan(true), () => clockMs);
    expect(reduced.getState().phase).toBe("waiting");
    reduced.stepForward(); // beat 2
    expect(reduced.getState().beat?.id).toBe("pullback");
    expect(reduced.getState().phase).toBe("waiting");
    reduced.stepForward(); // beat 3
    expect(reduced.getState().beat?.id).toBe("light");
    expect(reduced.getState().phase).toBe("waiting");
    reduced.stepForward(); // beat 4
    expect(reduced.getState().beat?.id).toBe("rock");
    expect(reduced.getState().phase).toBe("waiting");
    reduced.stepForward(); // beat 5 -> ends immediately
    expect(reduced.getState().phase).toBe("ended");
  });
});

describe("how the tour ends: the exit's layout tween and a view the visitor asked for", () => {
  it("flags the exit as settling in the same step as skip, and clears it on exitSettled", () => {
    const seen: boolean[] = [];
    controller.subscribe(() => {
      const s = controller.getState();
      if (s.phase === "ended") seen.push(s.exitSettling);
    });
    controller.stepForward(); // beat 2
    controller.skip();
    // The very first `ended` state a subscriber can read already says the layout is still moving.
    expect(seen[0]).toBe(true);
    expect(controller.getState().endedKeepingNeoView).toBe(false);

    controller.exitSettled();
    expect(controller.getState().exitSettling).toBe(false);
    expect(controller.getState().phase).toBe("ended");
  });

  it("flags the exit as settling when beat 5 ends by itself", () => {
    for (let i = 0; i < 4; i += 1) controller.stepForward(); // beat 5 playing
    controller.tick(5);
    expect(controller.getState().phase).toBe("ended");
    expect(controller.getState().exitSettling).toBe(true);
  });

  it("under reduced motion the exit is a cut: never settling", () => {
    const reduced = createTourController(makePlan(true), () => clockMs);
    reduced.skip();
    expect(reduced.getState().exitSettling).toBe(false);
    reduced.restart();
    for (let i = 0; i < 4; i += 1) reduced.stepForward();
    expect(reduced.getState().phase).toBe("ended");
    expect(reduced.getState().exitSettling).toBe(false);
  });

  it("skip({ keepNeoView }) ends the tour and says the visitor's view stays", () => {
    controller.stepForward(); // beat 2
    controller.skip({ keepNeoView: true });
    expect(controller.getState().phase).toBe("ended");
    expect(controller.getState().endedKeepingNeoView).toBe(true);
  });

  it("restart clears both flags, and exitSettled does nothing while the tour runs", () => {
    controller.skip({ keepNeoView: true });
    controller.restart();
    expect(controller.getState().endedKeepingNeoView).toBe(false);
    expect(controller.getState().exitSettling).toBe(false);
    const before = controller.getState();
    controller.exitSettled();
    expect(controller.getState()).toBe(before);
  });
});

describe("first step by itself (auto-step)", () => {
  it("steps from beat 1 to beat 2 at about 5 s of visible tick with no input, and not before", () => {
    expect(AUTO_STEP_DELAY_SEC).toBe(5);
    controller.tick(4.9);
    expect(controller.getState().beat?.id).toBe("intro");
    expect(controller.getState().phase).toBe("waiting");

    // Hidden page does not count
    controller.tick(10, { pageVisible: false });
    expect(controller.getState().beat?.id).toBe("intro");

    controller.tick(0.2, { pageVisible: true });
    expect(controller.getState().beat?.id).toBe("pullback");
    expect(controller.getState().phase).toBe("playing");
    expect(controller.getState().autoStepArmed).toBe(false);
  });

  it("cancels auto-step for the load on any visitorInput before 5 s", () => {
    controller.tick(2);
    controller.visitorInput();
    expect(controller.getState().autoStepArmed).toBe(false);
    controller.tick(10);
    expect(controller.getState().beat?.id).toBe("intro");
  });

  it("never auto-steps after restart or after stepping back to beat 1", () => {
    controller.stepForward(); // beat 2
    controller.stepBack(); // back to beat 1
    expect(controller.getState().autoStepArmed).toBe(false);
    controller.tick(10);
    expect(controller.getState().beat?.id).toBe("intro");

    controller.skip();
    controller.restart();
    expect(controller.getState().autoStepArmed).toBe(false);
    controller.tick(10);
    expect(controller.getState().beat?.id).toBe("intro");
  });

  it("never auto-steps under reduced motion", () => {
    const reduced = createTourController(makePlan(true), () => clockMs);
    expect(reduced.getState().autoStepArmed).toBe(false);
    reduced.tick(20);
    expect(reduced.getState().beat?.id).toBe("intro");
  });

  it("consumeTrailingScroll absorbs flick momentum after a scroll step and clears after stillness", () => {
    expect(controller.consumeTrailingScroll()).toBe(false);
    controller.stepForward("scroll");
    clockMs += 100;
    expect(controller.consumeTrailingScroll()).toBe(true);
    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 10;
    expect(controller.consumeTrailingScroll()).toBe(false);
  });

  it("noteScrollActivity keeps momentum from an inner list scroll from stepping the tour", () => {
    controller.noteScrollActivity();
    clockMs += 80;
    controller.stepForward("scroll");
    expect(controller.getState().beat?.id).toBe("intro");

    clockMs += SCROLL_DEBOUNCE_SEC * 1000 + 10;
    controller.stepForward("scroll");
    expect(controller.getState().beat?.id).toBe("pullback");
  });
});
