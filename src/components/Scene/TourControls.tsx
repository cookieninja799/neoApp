"use client";

import { NEXT_LABEL, SKIP_LABEL, TOUR_CONTROLS_LABEL } from "@/lib/scene/copy.tour";

export interface TourControlsProps {
  readonly showTourControls: boolean;
  readonly nextBright: boolean;
  readonly nextCue: string;
  readonly nextCueId: string;
  readonly onSkip: () => void;
  readonly onNext: () => void;
}

/**
 * Skip and Next (ticket 01), drawn for `TourHud`. Its own module so a test can render `TourHud`
 * and press the handlers `TourHud` really passes here. "Start the tour again" is on the dim line
 * once the tour has ended (guided-tour 03, `DimLine`).
 */
export function TourControls({
  showTourControls,
  nextBright,
  nextCue,
  nextCueId,
  onSkip,
  onNext,
}: TourControlsProps) {
  if (!showTourControls) return null;
  return (
    <div
      role="group"
      aria-label={TOUR_CONTROLS_LABEL}
      data-testid="tour-controls"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-20 flex items-center justify-center gap-2 sm:inset-x-4 sm:bottom-4"
    >
      <button
        type="button"
        data-testid="tour-skip"
        data-skip=""
        onClick={onSkip}
        className="pointer-events-auto inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/85 px-4 py-2 text-xs font-medium text-slate-200 backdrop-blur-md transition-colors hover:border-slate-400 hover:bg-slate-900 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm"
      >
        {SKIP_LABEL}
      </button>
      <button
        type="button"
        data-testid="tour-next"
        data-next-state={nextBright ? "ready" : "playing"}
        aria-label={NEXT_LABEL}
        aria-describedby={nextCueId}
        onClick={onNext}
        className={`pointer-events-auto inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg border px-4 py-2 text-xs font-medium backdrop-blur-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:text-sm ${
          nextBright
            ? "border-sky-400/85 bg-sky-950/90 text-sky-50 hover:border-sky-300 hover:bg-sky-900/90"
            : "border-slate-700/80 bg-slate-950/75 text-slate-300 hover:border-slate-500 hover:text-slate-100"
        }`}
      >
        <span aria-hidden="true">{NEXT_LABEL}</span>
        <span id={nextCueId} className="text-[11px] font-normal opacity-80">
          {nextCue}
        </span>
      </button>
    </div>
  );
}
