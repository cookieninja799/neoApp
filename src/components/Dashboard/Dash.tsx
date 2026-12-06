import React from 'react';
import type { NeoDayResult } from '@/lib/neo/types';
import CollapsibleNeoList from './CollapsibleNeoList';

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

  return <CollapsibleNeoList day={result.day} />;
}
