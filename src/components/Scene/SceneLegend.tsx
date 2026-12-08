"use client";

import { useId, useState } from "react";
import { MOON_ORBIT_LABEL } from "@/lib/neo/overlay";
import { KEY_LABEL } from "@/lib/scene/copy.opening";
import { legendLineFor } from "@/lib/scene/copy.mode";
import { effectiveLayout } from "@/lib/scene/compressedFit";
import { useSceneState } from "@/lib/scene/useSceneState";
import { TRAILS_LEGEND } from "@/lib/scene/copy.trails";
import { TERMS } from "@/lib/terms";

function TagBadge({ tag }: { tag: "NASA" | "drawn" }) {
  const styles =
    tag === "NASA"
      ? "border-sky-700 bg-sky-950 text-sky-200"
      : "border-slate-600 bg-slate-900 text-slate-200";
  return (
    <span
      className={`ml-1.5 inline-block rounded border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${styles}`}
    >
      {tag}
    </span>
  );
}

export interface SceneLegendProps {
  /** For tests; the Scene reads the layout from the shared state. */
  readonly layout?: number;
  /** The phone layout: the lines after the first fold under "Key". */
  readonly phone?: boolean;
  /** For tests: the phone's Key fold starts open. */
  readonly initialKeyOpen?: boolean;
}

/**
 * The always-visible legend, placed by the HUD (`SceneHud.tsx`): a bottom
 * corner on desktop, the bottom of the stack on a phone. The distance line
 * says which layout is on screen: compressed whenever the picture is not
 * fully true. On a phone only the first line stays; the trails line and the
 * two ring meanings fold under "Key" (a real button with `aria-expanded`),
 * folded at first. Desktop shows every line and has no Key button.
 */
export default function SceneLegend({
  layout,
  phone = false,
  initialKeyOpen = false,
}: SceneLegendProps = {}) {
  const { track, trackPosition, distanceMode, neoViewTarget } = useSceneState();
  const foldId = useId();
  const [keyOpen, setKeyOpen] = useState(initialKeyOpen);
  const shown =
    layout ??
    (track
      ? effectiveLayout(track, trackPosition, distanceMode, neoViewTarget)
      : 0);
  const showRest = !phone || keyOpen;
  return (
    <aside
      aria-label="Scene legend"
      data-testid="scene-legend"
      className={`pointer-events-auto rounded-lg border border-slate-700/80 bg-slate-950/90 text-xs text-slate-100 backdrop-blur-md ${
        phone ? "w-full px-2.5 py-0.5" : "px-4 py-2.5"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="leading-snug text-slate-100">
          <span>{legendLineFor(shown)}</span>
          <TagBadge tag="drawn" />
        </p>
        {phone && (
          <button
            type="button"
            data-testid="legend-key"
            aria-expanded={keyOpen}
            aria-controls={keyOpen ? foldId : undefined}
            onClick={() => setKeyOpen((open) => !open)}
            className="min-h-11 min-w-11 shrink-0 rounded border border-slate-500 bg-slate-900 px-3 text-xs font-medium text-slate-50 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
          >
            {KEY_LABEL}
          </button>
        )}
      </div>
      {showRest && (
        <div id={foldId} data-testid="legend-rest" className={phone ? "pb-1" : ""}>
        <p className="mt-1 leading-snug text-slate-200">
          <span>{TRAILS_LEGEND}</span>
          <TagBadge tag="drawn" />
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-slate-200">
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#7f9bb8]"
            />
            <span>{MOON_ORBIT_LABEL}</span>
            <TagBadge tag="drawn" />
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#e5b869]"
            />
            <span>{TERMS.potentiallyHazardous.label}</span>
            <TagBadge tag="NASA" />
          </span>
        </div>
        </div>
      )}
    </aside>
  );
}
