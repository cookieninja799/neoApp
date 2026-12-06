import React from 'react';
import type { NeoDayResult } from '@/lib/neo/types';
import Summary from './Summary';
import NeoList from './NeoList';

interface DashboardProps {
  result: NeoDayResult;
}

export default function Dashboard({ result }: DashboardProps) {
  if (!result.ok) {
    return (
      <p
        role="status"
        className="my-4 rounded-lg border border-slate-300 bg-slate-100 px-4 py-3 text-center text-sm text-slate-800"
      >
        Today&apos;s near-Earth object data from NASA is not available right now. Please check back shortly.
      </p>
    );
  }

  return (
    <div>
      {result.day.source !== 'live' && (
        <p
          role="status"
          className="my-4 rounded-lg border border-slate-300 bg-slate-100 px-4 py-2 text-center text-sm text-slate-800"
        >
          Showing {result.day.date}: NASA&apos;s feed is not available right now.
        </p>
      )}
      <Summary neos={result.day.neos} />
      <NeoList neos={result.day.neos} />
    </div>
  );
}
