import React from "react";
import AccessibleNeoList from "@/components/AccessibleNeoList";
import type { NeoDayResult } from "@/lib/neo/types";

interface DashboardProps {
  result: NeoDayResult;
}

export default function Dashboard({ result }: DashboardProps) {
  if (!result.ok) {
    return (
      <p
        role="status"
        className="container my-4 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-center text-sm text-slate-100"
      >
        Today&apos;s near-Earth object data from NASA is not available right
        now. Please check back shortly.
      </p>
    );
  }

  return (
    <div className="container my-4">
      <AccessibleNeoList
        day={result.day}
        collapsible
        idPrefix="accessible-neo-list"
      />
    </div>
  );
}
