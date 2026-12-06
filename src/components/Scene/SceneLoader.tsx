"use client";

import { Component, type ReactNode, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import type { Neo, NeoDay, NeoDayResult } from "@/lib/neo/types";
import { TERMS } from "@/lib/terms";

const WEBGL_UNAVAILABLE_SENTENCE =
  "The 3D Scene is not shown because WebGL is not available in this browser.";

function detectWebGLSupport(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return true;
  }

  try {
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("webgl", { failIfMajorPerformanceCaveat: false }) ??
      canvas.getContext("experimental-webgl");

    if (!gl) {
      return false;
    }

    if ("getExtension" in gl && typeof gl.getExtension === "function") {
      const loseContext = gl.getExtension("WEBGL_lose_context");
      if (loseContext && typeof loseContext.loseContext === "function") {
        loseContext.loseContext();
      }
    }

    return true;
  } catch {
    return false;
  }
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
  fallback: ReactNode;
  onError?: () => void;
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
    this.props.onError?.();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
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

export interface SceneCardProps {
  result: NeoDayResult;
}

function NoWebGLFallback({ day }: { day: NeoDay }) {
  return (
    <div data-testid="no-webgl-fallback" className="w-full">
      <AccessibleNeoList
        day={day}
        collapsible={false}
        fallbackReason={WEBGL_UNAVAILABLE_SENTENCE}
        idPrefix="webgl-fallback"
      />
    </div>
  );
}

let cachedWebGLSupport: boolean | null = null;

function subscribeNoop(): () => void {
  return () => {};
}

function getWebGLClientSnapshot(): "supported" | "unavailable" {
  if (cachedWebGLSupport === null) {
    cachedWebGLSupport = detectWebGLSupport();
  }
  return cachedWebGLSupport ? "supported" : "unavailable";
}

function getWebGLServerSnapshot(): "checking" {
  return "checking";
}

function SceneView({ day }: { day: NeoDay }) {
  const [selectedNeo, setSelectedNeo] = useState<Neo | null>(null);
  const [boundaryFailed, setBoundaryFailed] = useState(false);
  const detectedWebgl = useSyncExternalStore(
    subscribeNoop,
    getWebGLClientSnapshot,
    getWebGLServerSnapshot
  );
  const webglStatus = boundaryFailed ? "unavailable" : detectedWebgl;

  if (webglStatus === "unavailable") {
    return <NoWebGLFallback day={day} />;
  }

  return (
    <div className="relative h-96 w-full overflow-hidden rounded-md bg-[#050814] sm:h-[30rem]">
      {webglStatus === "checking" ? (
        <ScenePoster
          title="Loading the 3D Scene of Today's NEOs"
          detail="Preparing Earth and the Moon's orbit..."
          showSpinner
        />
      ) : (
        <SceneErrorBoundary
          fallback={
            <div className="h-full overflow-y-auto">
              <NoWebGLFallback day={day} />
            </div>
          }
          onError={() => setBoundaryFailed(true)}
        >
          <SceneCanvas
            neos={day.neos}
            selectedNeoId={selectedNeo?.id ?? null}
            onSelectNeo={(neo) => setSelectedNeo(neo)}
            onClearSelection={() => setSelectedNeo(null)}
          />
        </SceneErrorBoundary>
      )}

      {day.neos.length === 0 && (
        <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
          <p className="rounded-md bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200">
            No NEOs have a Close approach on {day.date}.
          </p>
        </div>
      )}

      {selectedNeo && (
        <div
          data-testid="scene-picked-neo"
          className="absolute bottom-3 left-3 right-3 max-w-md rounded-md border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs text-slate-100 backdrop-blur-sm sm:right-auto"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <span className="text-slate-300">Selected NEO: </span>
              <span className="font-semibold text-white">
                {selectedNeo.name}
              </span>
              {selectedNeo.isPotentiallyHazardous && (
                <span className="ml-2 rounded border border-amber-400/50 bg-amber-400/10 px-1.5 py-0.5 text-[11px] text-amber-200">
                  {TERMS.potentiallyHazardous.label}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSelectedNeo(null)}
              className="rounded px-1.5 py-0.5 text-slate-200 hover:bg-slate-800 hover:text-white"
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
                className="underline decoration-amber-300/60 underline-offset-2 hover:text-white"
              >
                {TERMS.potentiallyHazardous.linkLabel}
              </a>
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export default function SceneCard({ result }: SceneCardProps) {
  return (
    <section
      aria-label="Today's NEOs 3D Scene"
      className="container my-4 rounded-lg bg-slate-950 p-4 text-slate-100 shadow"
    >
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold text-slate-100">
          Today&apos;s NEOs Scene
        </h2>
        {result.ok && (
          <p className="text-xs text-slate-300">
            {result.day.date} UTC · Drag to orbit, scroll to zoom, click a NEO
            to select
          </p>
        )}
      </div>

      {result.ok ? (
        <SceneView day={result.day} />
      ) : (
        <div className="h-96 w-full sm:h-[30rem]">
          <ScenePoster
            title="Today's NEOs unavailable"
            detail="The Scene could not load Today's NEOs right now."
          />
        </div>
      )}
    </section>
  );
}
