"use client";

import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import NeoPanel from "@/components/NeoPanel";
import { formatSceneOverlay } from "@/lib/neo/overlay";
import type { Neo, NeoDay, NeoDayResult } from "@/lib/neo/types";
import {
  BEAT1_DESCRIPTION,
  BEAT1_HEADING,
  MORE_ABOUT_NEOS_LABEL,
  MORE_ABOUT_NEOS_URL,
} from "@/lib/scene/copy.tour";
import { registerNeos } from "@/lib/scene/neoViewControl";
import type { ClosestNeo } from "@/lib/scene/sceneState";
import { tourVisibility } from "@/lib/scene/tourVisibility";
import { useSceneState } from "@/lib/scene/useSceneState";
import {
  reportSceneError,
  useSceneAvailability,
  type SceneAvailability,
} from "./sceneAvailability";
import SceneHud from "./SceneHud";
import { TourHud, useTourState } from "./TourHud";

const WEBGL_UNAVAILABLE_SENTENCE =
  "The 3D Scene is not shown because WebGL is not available in this browser.";

const SCENE_ERROR_SENTENCE = "The 3D Scene could not be shown right now.";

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

function ScenePoster({
  title,
  detail,
  showSpinner = false,
}: {
  title: string;
  detail: string;
  showSpinner?: boolean;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex h-full w-full flex-col items-center justify-center bg-[#050814] px-6 text-center text-slate-200"
    >
      {showSpinner && (
        <div className="mb-3 h-10 w-10 rounded-full border-2 border-slate-600 border-t-sky-300" />
      )}
      <p className="text-sm font-medium tracking-wide text-slate-100">
        {title}
      </p>
      <p className="mt-1 text-xs text-slate-300">{detail}</p>
    </div>
  );
}

interface SceneErrorBoundaryProps {
  children: ReactNode;
}

interface SceneErrorBoundaryState {
  hasError: boolean;
}

class SceneErrorBoundary extends Component<
  SceneErrorBoundaryProps,
  SceneErrorBoundaryState
> {
  state: SceneErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): SceneErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    reportSceneError();
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}

// WebGL / Three.js require browser APIs; in the Next.js App Router,
// `ssr: false` must live inside a Client Component.
const SceneCanvas = dynamic(() => import("./SceneCanvas"), {
  ssr: false,
  loading: () => (
    <ScenePoster
      title="Loading the 3D Scene of Today's NEOs"
      detail="Preparing Earth and the Moon's orbit..."
      showSpinner
    />
  ),
});

export interface ScenePageProps {
  result: NeoDayResult;
}

/**
 * Development only: keep Beat 1's list, title card, and fallback in sync with
 * `?fixture=far|close|empty|stored` during runtime checks. Dead code in production.
 */
function useDevFixtureDay(day: NeoDay): NeoDay {
  const [override, setOverride] = useState<NeoDay | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    const which = new URLSearchParams(window.location.search).get("fixture");
    let cancelled = false;
    if (which === "empty") {
      void Promise.resolve().then(() => {
        if (!cancelled) setOverride({ ...day, neos: [] });
      });
      return () => {
        cancelled = true;
      };
    }
    if (which === "stored") {
      void Promise.resolve().then(() => {
        if (!cancelled) setOverride({ ...day, source: "snapshot" });
      });
      return () => {
        cancelled = true;
      };
    }
    if (which !== "far" && which !== "close" && which !== "busy") return;
    void import("@/lib/scene/space.fixtures").then((mod) => {
      if (!cancelled) {
        const neos =
          which === "close"
            ? [...mod.CLOSE_PASS_DAY]
            : which === "busy"
              ? Array.from({ length: 12 }, (_, i) => ({
                  ...mod.FAR_DAY[i % mod.FAR_DAY.length],
                  id: `fx-busy-${i + 1}`,
                  name: `(fixture busy ${i + 1})`,
                  missDistanceLunar: 12 + i * 9,
                  missDistanceKm: Math.round((12 + i * 9) * 384_400),
                  isPotentiallyHazardous: i === 1,
                }))
              : [...mod.FAR_DAY];
        setOverride({
          date: "2026-12-06",
          source: "live",
          droppedCount: 0,
          neos,
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [day]);
  return override ?? day;
}

function SceneView({
  day: serverDay,
  availability,
}: {
  day: NeoDay;
  availability: SceneAvailability;
}) {
  const day = useDevFixtureDay(serverDay);
  const tour = useTourState();
  const { distanceMode } = useSceneState();
  const [exitTweening, setExitTweening] = useState(false);
  const [selectedNeo, setSelectedNeo] = useState<Neo | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const listButtonRef = useRef<HTMLButtonElement>(null);
  const drawerHeadingRef = useRef<HTMLHeadingElement>(null);
  const wasListOpenRef = useRef(false);
  const wasPanelOpenRef = useRef(false);
  const panelReturnFocusRef = useRef<HTMLElement | null>(null);
  const overlay = formatSceneOverlay(day);

  // The view from a NEO words its pill and caption from NASA's numbers for today's NEOs.
  useEffect(() => {
    registerNeos(day.neos);
  }, [day.neos]);

  const handleSelectNeoFromScene = useCallback((neo: Neo) => {
    if (!wasPanelOpenRef.current) {
      const active = document.activeElement;
      panelReturnFocusRef.current =
        active instanceof HTMLElement && active !== document.body
          ? active
          : null;
    }
    setListOpen(false);
    setSelectedNeo(neo);
  }, []);

  const handleSelectNeoFromList = useCallback(
    (neoId: string) => {
      const neo = day.neos.find((item) => item.id === neoId);
      if (!neo) return;
      panelReturnFocusRef.current = listButtonRef.current;
      setListOpen(false);
      setSelectedNeo(neo);
    },
    [day.neos]
  );

  // The readout's "Closest today" opens that NEO's panel: the Scene state names
  // it (NASA's name), so it is found among the day's NEOs by that name.
  const handleSelectClosest = useCallback(
    (closest: ClosestNeo) => {
      const neo = day.neos.find((item) => item.name === closest.name);
      if (neo) handleSelectNeoFromScene(neo);
    },
    [day.neos, handleSelectNeoFromScene]
  );

  const handleClosePanel = useCallback(() => {
    setSelectedNeo(null);
  }, []);

  const handleToggleList = useCallback(() => {
    if (listOpen) {
      setListOpen(false);
    } else {
      panelReturnFocusRef.current = null;
      setSelectedNeo(null);
      setListOpen(true);
    }
  }, [listOpen]);

  useEffect(() => {
    if (listOpen) {
      drawerHeadingRef.current?.focus();
    } else if (wasListOpenRef.current && !selectedNeo) {
      listButtonRef.current?.focus();
    }
    wasListOpenRef.current = listOpen;
  }, [listOpen, selectedNeo]);

  useEffect(() => {
    if (!selectedNeo && wasPanelOpenRef.current && !listOpen) {
      const target = panelReturnFocusRef.current;
      if (target && target.isConnected) {
        target.focus();
      } else {
        listButtonRef.current?.focus();
      }
      panelReturnFocusRef.current = null;
    }
    wasPanelOpenRef.current = selectedNeo !== null;
  }, [selectedNeo, listOpen]);

  useEffect(() => {
    if (!listOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setListOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [listOpen]);

  if (availability === "no-webgl" || availability === "scene-error") {
    const fallbackReason =
      availability === "no-webgl"
        ? WEBGL_UNAVAILABLE_SENTENCE
        : SCENE_ERROR_SENTENCE;

    return (
      <main className="min-h-dvh w-full bg-[#050814] px-4 py-6 text-slate-100 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-4">
          <header className="space-y-1">
            <h1 className="text-xl font-semibold tracking-tight text-slate-50 sm:text-2xl">
              {overlay.title}
            </h1>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-200">
              <span>{overlay.dateLabel}</span>
              <span aria-hidden="true" className="text-slate-400">
                ·
              </span>
              <span>
                {overlay.countLabel}
                <TagBadge tag="NASA" />
              </span>
            </p>
          </header>

          <section
            aria-labelledby="fallback-what-are-neos"
            data-testid="fallback-beat1-intro"
            className="rounded-lg border border-slate-800 bg-slate-950 p-4 text-slate-100"
          >
            <h2
              id="fallback-what-are-neos"
              className="text-base font-semibold text-slate-50"
            >
              {BEAT1_HEADING}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-200">
              {BEAT1_DESCRIPTION}
            </p>
            <a
              href={MORE_ABOUT_NEOS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-block rounded text-sm font-medium text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              {MORE_ABOUT_NEOS_LABEL}
            </a>
          </section>

          <div data-testid="no-webgl-fallback" className="w-full">
            <AccessibleNeoList
              day={day}
              fallbackReason={fallbackReason}
              idPrefix="scene-fallback"
            />
          </div>
        </div>
      </main>
    );
  }

  const tourVis = tourVisibility({
    phase: tour.phase,
    beatId: tour.beat?.id ?? null,
    labelException: tour.beat?.labelException ?? "none",
    layout: tour.beat?.layout,
    layoutLabeled: tour.beat?.layoutLabeled,
    distanceMode,
  });

  // Use visibility: hidden (`!invisible`) rather than display: none (`!hidden`) so EarthPip
  // and RulerLayer keep non-zero layout measurements and stay centered once the tour ends (B3).
  return (
    <main
      aria-label="Today's NEOs 3D Scene"
      className={`relative h-dvh w-full overflow-hidden bg-[#050814] text-slate-100${
        !tourVis.showRulerRingLabels
          ? ' [&_[data-testid^="ruler-ring-label-"]]:!invisible'
          : ""
      }${!tourVis.showEarthLabel ? ' [&_[data-testid="earth-pip-label"]]:!invisible' : ""}`}
    >
      {/* Full-viewport 3D Scene */}
      <div className="absolute inset-0">
        {availability === "checking" ? (
          <ScenePoster
            title="Loading the 3D Scene of Today's NEOs"
            detail="Preparing Earth and the Moon's orbit..."
            showSpinner
          />
        ) : (
          <SceneErrorBoundary>
            <SceneCanvas
              neos={day.neos}
              selectedNeoId={selectedNeo?.id ?? null}
              onSelectNeo={handleSelectNeoFromScene}
              onClearSelection={handleClosePanel}
            />
          </SceneErrorBoundary>
        )}
      </div>

      {/* Top overlay: Title, date, stored-day notice (left), accessible list trigger (right), and empty-day sentence below */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-col gap-2 sm:inset-x-4 sm:top-4">
        <header className="flex items-start justify-between gap-2">
          <div data-title-card="" className="pointer-events-auto max-w-[min(24rem,calc(100vw-12.5rem))] rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 backdrop-blur-md sm:max-w-md sm:px-4 sm:py-2.5">
            <h1 className="text-base font-semibold leading-tight tracking-tight text-slate-50 sm:text-lg">
              {overlay.title}
            </h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-200 sm:text-sm">
              <span data-testid="overlay-date">{overlay.dateLabel}</span>
              <span
                aria-hidden="true"
                className="hidden text-slate-400 sm:inline"
              >
                ·
              </span>
              <span data-testid="overlay-count">
                {overlay.countLabel}
                <TagBadge tag="NASA" />
              </span>
            </p>
            {overlay.sourceNotice && (
              <p
                role="status"
                data-testid="stored-day-notice"
                className="mt-1.5 rounded border border-slate-700 bg-slate-900/95 px-2.5 py-1 text-xs leading-snug text-slate-100"
              >
                {overlay.sourceNotice}
              </p>
            )}
          </div>

          <button
            ref={listButtonRef}
            type="button"
            onClick={handleToggleList}
            aria-expanded={listOpen}
            aria-controls="accessible-neo-list-drawer"
            className="pointer-events-auto shrink-0 whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors hover:border-slate-500 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:px-3.5 sm:text-sm"
          >
            {listOpen ? "Hide list" : "Today's NEOs list"}
          </button>
        </header>

        {/* Empty-day calm sentence (hidden during beat 1 where beat 1's block holds it) */}
        {overlay.emptyDaySentence && tour.beat?.id !== "intro" && (
          <div className="flex justify-center">
            <p
              role="status"
              data-testid="empty-day-notice"
              className="rounded-lg border border-slate-700/80 bg-slate-950/90 px-4 py-2 text-center text-xs text-slate-100 backdrop-blur-md sm:text-sm"
            >
              {overlay.emptyDaySentence}
            </p>
          </div>
        )}
      </div>

      {/* Guided tour HUD (mounted right after the header so Tab reaches Skip & Next right after the title card) */}
      <TourHud
        day={day}
        overlayOpen={listOpen || selectedNeo !== null}
        onExitTweenChange={setExitTweening}
      />

      {/* Keyboard- and screen-reader-reachable Today's NEOs list overlay */}
      {listOpen && (
        <div
          id="accessible-neo-list-drawer"
          data-tour-overlay=""
          role="region"
          aria-label="Today's NEOs list"
          className="absolute inset-x-3 bottom-32 top-16 z-20 flex flex-col overflow-hidden rounded-lg border border-slate-700 bg-slate-950/95 shadow-2xl backdrop-blur-md sm:inset-x-auto sm:bottom-24 sm:right-4 sm:top-16 sm:w-[28rem]"
        >
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-2.5">
            <h2
              ref={drawerHeadingRef}
              tabIndex={-1}
              className="rounded text-sm font-semibold text-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              Today&apos;s NEOs list
            </h2>
            <button
              type="button"
              onClick={() => setListOpen(false)}
              className="rounded border border-slate-700 bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-100 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-3">
            <AccessibleNeoList
              day={day}
              idPrefix="accessible-neo-list"
              showSourceNotice={false}
              showEmptySentence={false}
              onSelectNeo={handleSelectNeoFromList}
            />
          </div>
        </div>
      )}

      {/* Selected NEO true-numbers panel (bottom sheet on phones, side panel on desktop) */}
      {selectedNeo && !listOpen && (
        <div data-tour-overlay="">
          <NeoPanel
            key={selectedNeo.id}
            neo={selectedNeo}
            onClose={handleClosePanel}
          />
        </div>
      )}

      <SceneHud
        escapeEnabled={!listOpen && !selectedNeo}
        sidePanelOpen={listOpen || selectedNeo !== null}
        distanceModeReady={!exitTweening}
        onSelectClosest={handleSelectClosest}
      />
    </main>
  );
}

export default function ScenePage({ result }: ScenePageProps) {
  const availability = useSceneAvailability();

  if (!result.ok) {
    return (
      <main className="flex h-dvh w-full flex-col items-center justify-center bg-[#050814] px-6 text-center text-slate-100">
        <h1 className="text-xl font-semibold text-slate-50">
          Today&apos;s NEOs
        </h1>
        <p
          role="status"
          className="mt-3 max-w-md rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-200"
        >
          Today&apos;s near-Earth object data from NASA is not available right
          now. Please check back shortly.
        </p>
      </main>
    );
  }

  return <SceneView day={result.day} availability={availability} />;
}
