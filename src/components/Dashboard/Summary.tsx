import React from 'react';
import type { Neo } from '@/lib/neo/types';

interface SummaryProps {
  neos: Neo[];
}

const Summary: React.FC<SummaryProps> = ({ neos }) => {
  const totalNeos = neos.length;

  const hazardousNeos = neos.filter(neo => neo.isPotentiallyHazardous).length;

  const closestNeo = neos.reduce<Neo | null>((closest, currentNeo) => {
    if (!closest) return currentNeo;
    return currentNeo.missDistanceKm < closest.missDistanceKm ? currentNeo : closest;
  }, null);

  const closestNeoDistance = closestNeo
    ? `${closestNeo.missDistanceKm.toLocaleString()} km`
    : 'N/A';

  return (
    <div className="summary-container p-4 my-4 bg-gray-200 rounded-lg shadow">
      <h2 className="text-lg font-bold text-center mb-2">Daily NEO Summary</h2>
      <div className="grid grid-cols-3 gap-4 text-center">
        <div>
          <span className="block font-semibold">{totalNeos}</span>
          <span className="text-sm">Total NEOs</span>
        </div>
        <div>
          <span className="block font-semibold">{hazardousNeos}</span>
          <span className="text-sm">Potentially Hazardous</span>
        </div>
        <div>
          <span className="block font-semibold">{closestNeoDistance}</span>
          <span className="text-sm">Closest Approach</span>
        </div>
      </div>
    </div>
  );
};

export default Summary;
