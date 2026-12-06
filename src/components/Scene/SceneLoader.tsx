"use client";

import { Component, type ReactNode, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import {
  formatSceneOverlay,
  MOON_ORBIT_LABEL,
  SCENE_LEGEND_DRAWN,
} from "@/lib/neo/overlay";
import type { Neo, NeoDay, NeoDayResult } from "@/lib/neo/types";
import { TERMS } from "@/lib/terms";
import {
  reportSceneError,
  useSceneAvailability,
  type SceneAvailability,
} from "./sceneAvailability";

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

function SceneView({
  day,
  availability,
}: {
  day: NeoDay;
  availability: SceneAvailability;
}) {
  const [selectedNeo, setSelectedNeo] = useState<Neo | null>(null);
  const [listOpen, setListOpen] = useState(false);
  const listButtonRef = useRef<HTMLButtonElement>(null);
  const drawerHeadingRef = useRef<HTMLHeadingElement>(null);
  const wasListOpenRef = useRef(false);
  const overlay = formatSceneOverlay(day);

  useEffect(() => {
    if (listOpen) {
      drawerHeadingRef.current?.focus();
    } else if (wasListOpenRef.current) {
      listButtonRef.current?.focus();
    }
    wasListOpenRef.current = listOpen;
  }, [listOpen]);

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

  return (
    <main
      aria-label="Today's NEOs 3D Scene"
      className="relative h-dvh w-full overflow-hidden bg-[#050814] text-slate-100"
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
              onSelectNeo={(neo) => setSelectedNeo(neo)}
              onClearSelection={() => setSelectedNeo(null)}
            />
          </SceneErrorBoundary>
        )}
      </div>

      {/* Top overlay: Title, date, stored-day notice (left), accessible list trigger (right), and empty-day sentence below */}
      <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-col gap-2 sm:inset-x-4 sm:top-4">
        <header className="flex items-start justify-between gap-2">
          <div className="pointer-events-auto max-w-[min(24rem,calc(100vw-10.5rem))] rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 backdrop-blur-md sm:max-w-md sm:px-4 sm:py-2.5">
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
            onClick={() => setListOpen((open) => !open)}
            aria-expanded={listOpen}
            aria-controls="accessible-neo-list-drawer"
            className="pointer-events-auto shrink-0 whitespace-nowrap rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs font-medium text-slate-100 backdrop-blur-md transition-colors hover:border-slate-500 hover:bg-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:px-3.5 sm:text-sm"
          >
            {listOpen ? "Hide list" : "Today's NEOs list"}
          </button>
        </header>

        {/* Empty-day calm sentence (in flow below header so it never collides with the title card) */}
        {overlay.emptyDaySentence && (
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

      {/* Keyboard- and screen-reader-reachable Today's NEOs list overlay */}
      {listOpen && (
        <div
          id="accessible-neo-list-drawer"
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
            />
          </div>
        </div>
      )}

      {/* Minimal selection indicator from ticket 07 (ticket 11 adds the true-numbers panel) */}
      {selectedNeo && !listOpen && (
        <div
          data-testid="scene-picked-neo"
          className="absolute bottom-28 left-3 right-3 z-10 max-w-md rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 backdrop-blur-md sm:bottom-24 sm:left-4 sm:right-auto"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-slate-300">Selected NEO: </span>
              <span className="font-semibold text-white">
                {selectedNeo.name}
              </span>
              {selectedNeo.isPotentiallyHazardous && (
                <span className="ml-2 rounded border border-amber-500/70 bg-amber-950 px-1.5 py-0.5 text-[11px] text-amber-200">
                  {TERMS.potentiallyHazardous.label}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedNeo(null)}
              className="rounded px-1.5 py-0.5 text-slate-200 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
            >
              Clear
            </button>
          </div>
          {selectedNeo.isPotentiallyHazardous && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-200">
              {TERMS.potentiallyHazardous.explanation}{" "}
              <a
                href={TERMS.potentiallyHazardous.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-200 underline decoration-amber-300/60 underline-offset-2 hover:text-white"
              >
                {TERMS.potentiallyHazardous.linkLabel}
              </a>
            </p>
          )}
        </div>
      )}

      {/* Always-visible bottom legend */}
      <footer className="pointer-events-none absolute inset-x-3 bottom-3 z-10 flex justify-center sm:inset-x-4 sm:bottom-4">
        <aside
          aria-label="Scene legend"
          data-testid="scene-legend"
          className="pointer-events-auto max-w-4xl rounded-lg border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 backdrop-blur-md sm:px-4 sm:py-2.5"
        >
          <p className="leading-snug text-slate-100">
            <span>{SCENE_LEGEND_DRAWN}</span>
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
