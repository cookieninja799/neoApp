"use client";

import { MOON_ORBIT_LABEL } from "@/lib/neo/overlay";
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

/**
 * Always-visible bottom legend. The distance line says which layout is on
 * screen: compressed whenever the picture is not fully true (`layout` is for
 * tests; the Scene reads it from the shared state).
 */
export default function SceneLegend({ layout }: { layout?: number } = {}) {
  const { track, trackPosition, distanceMode, neoViewTarget } = useSceneState();
  const shown =
    layout ??
    (track
      ? effectiveLayout(track, trackPosition, distanceMode, neoViewTarget)
      : 0);
  return (
    <footer className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center sm:inset-x-4 sm:bottom-4">
      <aside
        aria-label="Scene legend"
        data-testid="scene-legend"
        className="pointer-events-auto max-w-4xl rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 backdrop-blur-md sm:px-4 sm:py-2.5"
      >
        <p className="leading-snug text-slate-100">
          <span>{legendLineFor(shown)}</span>
          <TagBadge tag="drawn" />
        </p>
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
      </aside>
    </footer>
  );
}
