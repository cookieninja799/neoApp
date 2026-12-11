"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { ValueTagBadge } from "@/components/AccessibleNeoList";
import { formatDerivedLines } from "@/lib/derived-lines";
import { containedTabTarget } from "@/lib/focusContain";
import { formatNeoLines } from "@/lib/neo/format";
import type { Neo } from "@/lib/neo/types";
import {
  VIEW_FROM_HERE_DESCRIPTION,
  VIEW_FROM_HERE_LABEL,
} from "@/lib/scene/copy.view";
import { neoViewControl, registerNeo } from "@/lib/scene/neoViewControl";
import { useSceneState } from "@/lib/scene/useSceneState";
import { usePhoneLayout } from "@/components/Scene/SceneHud";
import { TERMS, type TermContent, type TermId } from "@/lib/terms";

const PANEL_FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])';

export type PanelKeyAction = { type: "close" } | { type: "focus"; index: number } | null;

/**
 * What a key does in the panel. Escape closes it. As a sheet (a phone) the panel is a modal
 * dialog, so Tab and Shift+Tab wrap inside it (`containedTabTarget`); as a side panel Tab is left
 * to the browser, so the live Scene beside it stays reachable.
 */
export function panelKeyAction(
  key: string,
  shiftKey: boolean,
  isSheet: boolean,
  focusableCount: number,
  activeIndex: number,
): PanelKeyAction {
  if (key === "Escape") return { type: "close" };
  if (key !== "Tab" || !isSheet) return null;
  const index = containedTabTarget(focusableCount, activeIndex, shiftKey);
  return index === null ? null : { type: "focus", index };
}

/** The dialog's modality: modal as a sheet over a backdrop, not as a side panel. */
export function sheetDialogProps(isSheet: boolean): { "aria-modal": boolean } {
  return { "aria-modal": isSheet };
}

export interface NeoPanelProps {
  neo: Neo;
  onClose: () => void;
  initialExpandedTermId?: TermId | null;
}

interface TermTriggerProps {
  term: TermContent;
  isExpanded: boolean;
  noteId: string;
  onToggle: (id: TermId) => void;
  buttonLabel?: string;
}

function TermTrigger({
  term,
  isExpanded,
  noteId,
  onToggle,
  buttonLabel,
}: TermTriggerProps) {
  return (
    <button
      type="button"
      onClick={() => onToggle(term.id)}
      aria-expanded={isExpanded}
      aria-controls={noteId}
      data-testid={`term-trigger-${term.id}`}
      className="inline-flex min-h-11 items-center gap-1 rounded border border-slate-700/90 bg-slate-900/90 px-2.5 py-2 text-[11px] font-medium text-sky-200 transition-colors hover:border-sky-400/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-6 sm:px-1.5 sm:py-0.5"
    >
      <span>{buttonLabel ?? `What is ${term.label}?`}</span>
      <span aria-hidden="true" className="text-[10px] text-slate-300">
        {isExpanded ? "−" : "+"}
      </span>
    </button>
  );
}

function TermNote({ term, noteId }: { term: TermContent; noteId: string }) {
  return (
    <div
      id={noteId}
      data-testid={`term-note-${term.id}`}
      className="mt-2 rounded-md border border-slate-700/80 bg-slate-900/95 px-3 py-2 text-xs leading-relaxed text-slate-200"
    >
      <p>{term.explanation}</p>
      <p className="mt-1.5">
        <a
          href={term.url}
          target="_blank"
          rel="noopener noreferrer"
          className="rounded text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
        >
          {term.linkLabel}
        </a>
        {term.secondaryUrl && term.secondaryLinkLabel && (
          <>
            {" "}
            <a
              href={term.secondaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded text-[11px] text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
            >
              {term.secondaryLinkLabel}
            </a>
          </>
        )}
      </p>
    </div>
  );
}

export default function NeoPanel({
  neo,
  onClose,
  initialExpandedTermId = null,
}: NeoPanelProps) {
  const [expandedTermId, setExpandedTermId] = useState<TermId | null>(
    initialExpandedTermId
  );
  const panelRef = useRef<HTMLElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const panelInstanceId = useId();

  const lines = formatNeoLines(neo);
  const derived = formatDerivedLines(neo.missDistanceKm);
  const headingId = `${panelInstanceId}-heading`;

  useEffect(() => {
    headingRef.current?.focus();
  }, [neo.id]);

  // A view from a NEO started somewhere else (a double tap, the NEO picker, `]` at Today) clears the
  // panel from the Scene. A panel opened during a view stays: the visitor asked for it.
  const { neoViewTarget } = useSceneState();
  const previousViewTarget = useRef(neoViewTarget);
  useEffect(() => {
    if (previousViewTarget.current === null && neoViewTarget !== null) {
      onClose();
    }
    previousViewTarget.current = neoViewTarget;
  }, [neoViewTarget, onClose]);

  const handleViewFromHere = () => {
    registerNeo(neo);
    if (neoViewControl.enter(neo.id)) {
      onClose();
    }
  };

  // Below `sm` (the HUD's phone layout, the same breakpoint as the classes below) the panel is a
  // sheet over a backdrop: a modal dialog that keeps keyboard focus inside it (scene-rebuild 12).
  // Above it is a side panel beside a live Scene.
  const isSheet = usePhoneLayout();

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const focusables = panelRef.current
        ? [...panelRef.current.querySelectorAll<HTMLElement>(PANEL_FOCUSABLE)]
        : [];
      const active = document.activeElement;
      const action = panelKeyAction(
        event.key,
        event.shiftKey,
        isSheet,
        focusables.length,
        active instanceof HTMLElement ? focusables.indexOf(active) : -1,
      );
      if (action === null) return;
      event.preventDefault();
      if (action.type === "close") onClose();
      else focusables[action.index]?.focus();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, isSheet]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (panelRef.current?.contains(target)) return;
      if (target instanceof Element) {
        if (target.closest("canvas")) return;
        if (target.closest('[data-testid="neo-panel-backdrop"]')) return;
        if (target.closest('[aria-controls="accessible-neo-list-drawer"]')) {
          return;
        }
      }
      onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [onClose]);

  const toggleTerm = (id: TermId) => {
    setExpandedTermId((current) => (current === id ? null : id));
  };

  const getNoteId = (id: TermId) => `${panelInstanceId}-term-${id}`;

  // Potentially hazardous classification. It leads the details when the NEO is hazardous, so a
  // phone sheet shows it first (scene-rebuild 12); otherwise it stays after the close approach.
  const classification = (
    <div
      className={
        lines.classification.isPotentiallyHazardous
          ? "rounded-lg border border-amber-500/60 bg-amber-950/35 p-3"
          : "rounded-lg border border-slate-800/90 bg-slate-900/60 p-3"
      }
    >
      <dt className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-300">
        <span className="inline-flex items-center">
          <span>Classification</span>
          <ValueTagBadge tag={lines.classification.tag} />
        </span>
        {!lines.classification.isPotentiallyHazardous && (
          <TermTrigger
            term={TERMS.potentiallyHazardous}
            isExpanded={expandedTermId === "potentiallyHazardous"}
            noteId={getNoteId("potentiallyHazardous")}
            onToggle={toggleTerm}
            buttonLabel="About Potentially hazardous"
          />
        )}
      </dt>

      <dd className="mt-1.5">
        {lines.classification.isPotentiallyHazardous ? (
          <>
            <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/70 bg-amber-950 px-2 py-0.5 text-xs font-medium text-amber-200">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-full border-2 border-[#e5b869]"
              />
              <span>{lines.classification.statusLabel}</span>
            </span>
            {lines.classification.explanation && (
              <p
                data-testid="potentially-hazardous-explanation"
                className="mt-2 text-xs leading-relaxed text-slate-200"
              >
                {lines.classification.explanation}{" "}
                {lines.classification.linkUrl &&
                  lines.classification.linkLabel && (
                    <a
                      href={lines.classification.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                    >
                      {lines.classification.linkLabel}
                    </a>
                  )}
              </p>
            )}
          </>
        ) : (
          <>
            <span className="text-slate-100">
              {lines.classification.statusLabel}
            </span>
            {expandedTermId === "potentiallyHazardous" && (
              <TermNote
                term={TERMS.potentiallyHazardous}
                noteId={getNoteId("potentiallyHazardous")}
              />
            )}
          </>
        )}
      </dd>
    </div>
  );

  return (
    <>
      {/* Phone tap-outside backdrop, barely tinted so the Scene above the sheet stays in view;
          desktop keeps the Scene directly clickable */}
      <div
        aria-hidden="true"
        data-testid="neo-panel-backdrop"
        data-neo-id={neo.id}
        onClick={onClose}
        className="fixed inset-0 z-20 bg-slate-950/10 sm:hidden"
      />

      <aside
        ref={panelRef}
        role="dialog"
        {...sheetDialogProps(isSheet)}
        aria-labelledby={headingId}
        data-testid="neo-panel"
        data-neo-id={neo.id}
        className="fixed inset-x-0 bottom-0 z-30 flex max-h-[55dvh] flex-col overflow-hidden rounded-t-2xl border-t border-slate-700/90 bg-slate-950/95 text-slate-100 shadow-2xl backdrop-blur-md sm:absolute sm:inset-x-auto sm:bottom-24 sm:right-4 sm:top-16 sm:max-h-none sm:w-[26rem] sm:rounded-xl sm:border"
      >
        {/* Decorative bottom-sheet handle on phones */}
        <div
          aria-hidden="true"
          className="flex justify-center pt-2.5 sm:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-slate-600" />
        </div>

        {/* Panel header */}
        <div className="border-b border-slate-800 px-4 pb-3 pt-2.5 sm:pt-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium uppercase tracking-wide text-slate-300">
                  {TERMS.neo.label}
                </span>
                <TermTrigger
                  term={TERMS.neo}
                  isExpanded={expandedTermId === "neo"}
                  noteId={getNoteId("neo")}
                  onToggle={toggleTerm}
                  buttonLabel="What is a NEO?"
                />
              </div>
              <h2
                id={headingId}
                ref={headingRef}
                tabIndex={-1}
                className="mt-1 truncate rounded text-lg font-semibold leading-snug text-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
              >
                {lines.name}
              </h2>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close NEO details panel"
              data-testid="neo-panel-close"
              className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-100 transition-colors hover:border-slate-500 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-6 sm:min-w-0 sm:px-2.5 sm:py-1"
            >
              Close
            </button>
          </div>

          {expandedTermId === "neo" && (
            <TermNote term={TERMS.neo} noteId={getNoteId("neo")} />
          )}

          <button
            type="button"
            onClick={handleViewFromHere}
            title={VIEW_FROM_HERE_DESCRIPTION}
            data-testid="neo-view-from-here"
            className="mt-2.5 inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-sky-600/80 bg-sky-950/80 px-3.5 py-2 text-sm font-medium text-sky-100 transition-colors hover:border-sky-300 hover:bg-sky-900/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-9"
          >
            {VIEW_FROM_HERE_LABEL}
          </button>
        </div>

        {/* Scrollable details body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-3.5">
          <dl className="space-y-3.5 text-sm">
            {lines.classification.isPotentiallyHazardous && classification}

            {/* Miss distance: leads with lunar distances, kilometers below */}
            <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-3">
              <dt className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center">
                  <span>{lines.missDistance.label}</span>
                  <ValueTagBadge tag={lines.missDistance.tag} />
                </span>
                <TermTrigger
                  term={TERMS.missDistance}
                  isExpanded={expandedTermId === "missDistance"}
                  noteId={getNoteId("missDistance")}
                  onToggle={toggleTerm}
                  buttonLabel="About Miss distance"
                />
              </dt>
              {expandedTermId === "missDistance" && (
                <TermNote
                  term={TERMS.missDistance}
                  noteId={getNoteId("missDistance")}
                />
              )}
              <dd className="mt-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-base font-semibold text-slate-50">
                    {lines.missDistance.value}
                  </span>
                  <TermTrigger
                    term={TERMS.lunarDistance}
                    isExpanded={expandedTermId === "lunarDistance"}
                    noteId={getNoteId("lunarDistance")}
                    onToggle={toggleTerm}
                    buttonLabel="What is a lunar distance?"
                  />
                </div>
                {expandedTermId === "lunarDistance" && (
                  <TermNote
                    term={TERMS.lunarDistance}
                    noteId={getNoteId("lunarDistance")}
                  />
                )}
                {lines.missDistance.secondaryValue && (
                  <span className="mt-1 block text-sm text-slate-300">
                    {lines.missDistance.secondaryValue}
                  </span>
                )}
              </dd>
            </div>

            {/* Derived lines: worked from NASA's Miss distance */}
            <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-3">
              <dt className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center">
                  <span>{derived.lightTravelTime.label}</span>
                  <ValueTagBadge tag={derived.lightTravelTime.tag} />
                </span>
                <TermTrigger
                  term={TERMS.lightTravelTime}
                  isExpanded={expandedTermId === "lightTravelTime"}
                  noteId={getNoteId("lightTravelTime")}
                  onToggle={toggleTerm}
                  buttonLabel="What is light travel time?"
                />
              </dt>
              {expandedTermId === "lightTravelTime" && (
                <TermNote
                  term={TERMS.lightTravelTime}
                  noteId={getNoteId("lightTravelTime")}
                />
              )}
              <dd className="mt-1 font-medium text-slate-100">
                {derived.lightTravelTime.value}
                <span className="mt-0.5 block text-xs font-normal text-slate-400">
                  {derived.lightTravelTime.note}
                </span>
              </dd>
            </div>

            <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-3">
              <dt className="text-xs font-medium text-slate-300">
                {derived.earthApparentSize.label}
                <ValueTagBadge tag={derived.earthApparentSize.tag} />
              </dt>
              <dd className="mt-1 font-medium text-slate-100">
                {derived.earthApparentSize.value}
                <span className="mt-0.5 block text-xs font-normal text-slate-400">
                  {derived.earthApparentSize.note}
                </span>
              </dd>
            </div>

            {/* Estimated diameter & Relative speed */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-3">
                <dt className="text-xs font-medium text-slate-300">
                  {lines.estimatedDiameter.label}
                  <ValueTagBadge tag={lines.estimatedDiameter.tag} />
                </dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {lines.estimatedDiameter.value}
                </dd>
              </div>

              <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-3">
                <dt className="text-xs font-medium text-slate-300">
                  {lines.speed.label}
                  <ValueTagBadge tag={lines.speed.tag} />
                </dt>
                <dd className="mt-1 font-medium text-slate-100">
                  {lines.speed.value}
                </dd>
              </div>
            </div>

            {/* Close approach */}
            <div className="rounded-lg border border-slate-800/90 bg-slate-900/60 p-3">
              <dt className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-300">
                <span className="inline-flex items-center">
                  <span>{lines.closeApproach.label}</span>
                  <ValueTagBadge tag={lines.closeApproach.tag} />
                </span>
                <TermTrigger
                  term={TERMS.closeApproach}
                  isExpanded={expandedTermId === "closeApproach"}
                  noteId={getNoteId("closeApproach")}
                  onToggle={toggleTerm}
                  buttonLabel="About Close approach"
                />
              </dt>
              {expandedTermId === "closeApproach" && (
                <TermNote
                  term={TERMS.closeApproach}
                  noteId={getNoteId("closeApproach")}
                />
              )}
              <dd className="mt-1 font-medium text-slate-100">
                {lines.closeApproach.value}
              </dd>
            </div>

            {!lines.classification.isPotentiallyHazardous && classification}
          </dl>

          {/* NASA JPL external link */}
          {lines.jplLink && (
            <div>
              <a
                href={lines.jplLink.href}
                target={lines.jplLink.target}
                rel={lines.jplLink.rel}
                data-testid="neo-jpl-link"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-sky-700/80 bg-sky-950/70 px-3.5 py-2 text-sm font-medium text-sky-100 transition-colors hover:border-sky-400 hover:bg-sky-900/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 sm:min-h-9"
              >
                {lines.jplLink.label}
              </a>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
