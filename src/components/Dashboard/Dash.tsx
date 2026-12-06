import React from 'react';
import type { NeoDayResult } from '@/lib/neo/types';
import Summary from './Summary';
import NeoList from './NeoList';

interface DashboardProps {
  result: NeoDayResult;
}

export default function Dashboard({ result }: DashboardProps) {
  if (!result.ok) {
    return <div>Error: {result.error.message}</div>;
  }

  return (
    <div>
      <Summary neos={result.day.neos} />
      <NeoList neos={result.day.neos} />
    </div>
  );
}
