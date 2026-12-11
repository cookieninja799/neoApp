import React from "react";
import {
  formatDaySourceNotice,
  formatEmptyDaySentence,
  formatNeoCount,
  formatNeoDayList,
  type ValueTag,
} from "@/lib/neo/format";
import { formatDerivedLines, formatFarDayLead } from "@/lib/derived-lines";
import type { NeoDay } from "@/lib/neo/types";

// Said after the fallback reason, so the numbers make up for the missing picture.
const FALLBACK_NUMBERS_SENTENCE =
  "Distances are given in numbers here because the picture is unavailable.";

export interface AccessibleNeoListProps {
  day: NeoDay;
  fallbackReason?: string;
  idPrefix?: string;
  showSourceNotice?: boolean;
  showEmptySentence?: boolean;
  onSelectNeo?: (neoId: string) => void;
}

export function ValueTagBadge({ tag }: { tag: ValueTag }) {
  return (
    <span className="ml-1.5 inline-block rounded border border-sky-700 bg-sky-950 px-1.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-sky-200">
      {tag}
    </span>
  );
}

export default function AccessibleNeoList({
  day,
  fallbackReason,
  idPrefix = "neo-list",
  showSourceNotice = true,
  showEmptySentence = true,
  onSelectNeo,
}: AccessibleNeoListProps) {
  const items = formatNeoDayList(day.neos);
  const sourceNotice = showSourceNotice ? formatDaySourceNotice(day) : null;
  const potentiallyHazardousCount = items.filter(
    (item) => item.classification.isPotentiallyHazardous
  ).length;
  const closestItem = items[0] ?? null;
  const kmById = new Map(day.neos.map((neo) => [neo.id, neo.missDistanceKm]));
  const farDayLead = formatFarDayLead(day.neos);
  const headingId = `${idPrefix}-heading`;

  const summaryText = `Today's NEOs list (${day.date} UTC · ${formatNeoCount(
    items.length
  )}${
    potentiallyHazardousCount > 0
      ? ` · ${potentiallyHazardousCount} Potentially hazardous`
      : ""
  })`;

  const listBody = (
    <div className="mt-3 space-y-3">
      {closestItem && (
        <p className="text-sm text-slate-200">
          Closest Miss distance: {closestItem.missDistanceSummary}
          <ValueTagBadge tag={closestItem.missDistance.tag} />
        </p>
      )}

      {farDayLead && (
        <p className="text-sm text-slate-200">
          {farDayLead}
          <ValueTagBadge tag="NASA" />
        </p>
      )}

      {items.length === 0 ? (
        showEmptySentence && (
          <p className="rounded-md border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200">
            {formatEmptyDaySentence(day.date)}
          </p>
        )
      ) : (
        <ol className="space-y-3">
          {items.map((item) => {
            const derived = formatDerivedLines(kmById.get(item.id) ?? 0);
            return (
              <li
                key={item.id}
                className="rounded-md border border-slate-800 bg-slate-900 p-3.5 text-slate-100"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-100">
                      {item.name}
                    </h3>
                    {item.classification.isPotentiallyHazardous && (
                      <span className="inline-flex items-center rounded border border-amber-500/70 bg-amber-950 px-2 py-0.5 text-xs font-medium text-amber-200">
                        {item.classification.statusLabel}
                      </span>
                    )}
                  </div>
                  {onSelectNeo && (
                    <button
                      type="button"
                      onClick={() => onSelectNeo(item.id)}
                      aria-label={`Open panel for ${item.name}`}
                      data-testid={`list-open-panel-${item.id}`}
                      className="inline-flex min-h-11 shrink-0 items-center rounded border border-sky-700/80 bg-sky-950/70 px-2.5 py-1 text-xs sm:min-h-6 font-medium text-sky-200 transition-colors hover:border-sky-400 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                    >
                      Open panel
                    </button>
                  )}
                </div>

                <dl className="mt-2.5 grid gap-y-2.5 text-sm sm:grid-cols-2 sm:gap-x-6">
                  <div>
                    <dt className="font-medium text-slate-300">
                      {item.missDistance.label}
                      <ValueTagBadge tag={item.missDistance.tag} />
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      <span className="block font-medium">
                        {item.missDistance.value}
                      </span>
                      {item.missDistance.secondaryValue && (
                        <span className="block text-slate-300">
                          {item.missDistance.secondaryValue}
                        </span>
                      )}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-medium text-slate-300">
                      {item.estimatedDiameter.label}
                      <ValueTagBadge tag={item.estimatedDiameter.tag} />
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      {item.estimatedDiameter.value}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-medium text-slate-300">
                      {item.speed.label}
                      <ValueTagBadge tag={item.speed.tag} />
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      {item.speed.value}
                    </dd>
                  </div>

                  <div>
                    <dt className="font-medium text-slate-300">
                      {item.closeApproach.label}
                      <ValueTagBadge tag={item.closeApproach.tag} />
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      {item.closeApproach.value}
                    </dd>
                  </div>

                  {[derived.lightTravelTime, derived.earthApparentSize].map(
                    (line) => (
                      <div key={line.label}>
                        <dt className="font-medium text-slate-300">
                          {line.label}
                          <ValueTagBadge tag={line.tag} />
                        </dt>
                        <dd className="mt-0.5 text-slate-100">
                          <span className="block">{line.value}</span>
                          <span className="block text-xs text-slate-400">
                            {line.note}
                          </span>
                        </dd>
                      </div>
                    )
                  )}

                  <div className="sm:col-span-2">
                    <dt className="font-medium text-slate-300">
                      Classification
                      <ValueTagBadge tag={item.classification.tag} />
                    </dt>
                    <dd className="mt-0.5 text-slate-100">
                      <span>{item.classification.statusLabel}</span>
                      {item.classification.explanation && (
                        <p className="mt-1 leading-relaxed text-slate-300">
                          {item.classification.explanation}{" "}
                          {item.classification.linkUrl &&
                            item.classification.linkLabel && (
                              <a
                                href={item.classification.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                              >
                                {item.classification.linkLabel}
                              </a>
                            )}
                        </p>
                      )}
                    </dd>
                  </div>
                </dl>

                {item.jplLink && (
                  <div className="mt-3">
                    <a
                      href={item.jplLink.href}
                      target={item.jplLink.target}
                      rel={item.jplLink.rel}
                      className="inline-block rounded text-sm text-sky-300 underline underline-offset-2 hover:text-sky-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                    >
                      {item.jplLink.label}
                    </a>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );

  return (
    <section
      aria-labelledby={headingId}
      className="w-full rounded-lg border border-slate-800 bg-slate-950 p-4 text-slate-100"
    >
      <h2 id={headingId} className="sr-only">
        Today&apos;s NEOs accessible list for {day.date} UTC
      </h2>

      {fallbackReason && (
        <p
          role="status"
          className="mb-3 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
        >
          {fallbackReason} {FALLBACK_NUMBERS_SENTENCE}
        </p>
      )}

      {sourceNotice && (
        <p
          role="status"
          className="mb-3 rounded-md border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-100"
        >
          {sourceNotice}
        </p>
      )}

      <div>
        <p className="text-sm font-semibold text-slate-100">{summaryText}</p>
        {listBody}
      </div>
    </section>
  );
}
