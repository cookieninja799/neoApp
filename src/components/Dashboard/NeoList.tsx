import React from 'react';
import { ScrollArea } from "@/components/ui/scroll-area";
import type { Neo } from '@/lib/neo/types';

interface NEOListProps {
  neos: Neo[];
}

const NEOList: React.FC<NEOListProps> = ({ neos }) => {
  if (neos.length === 0) {
    return <div className="neo-list-container my-4 p-4 bg-gray-100 rounded-lg shadow">No Near Earth Objects for today.</div>;
  }

  return (
    <div className="neo-list-container my-4 p-4 bg-gray-100 rounded-lg shadow">
      <h2 className="text-lg font-bold text-center mb-2">Todays NEO List</h2>
      <ScrollArea className="h-96 rounded-md border">
        <ul className="grid grid-cols-3 gap-4">
          {neos.map((neo) => (
            <li key={neo.id} className={`p-3 rounded-lg ${neo.isPotentiallyHazardous ? 'bg-red-200' : 'bg-green-200'}`}>
              <h4 className="font-bold">{neo.name}</h4>
              <p>Diameter: {neo.estimatedDiameterMeters.min.toFixed(2)}m - {neo.estimatedDiameterMeters.max.toFixed(2)}m</p>
              <p>Velocity: {(neo.relativeSpeedKmPerSec * 3600).toLocaleString()} km/h</p>
              <p>Miss Distance: {neo.missDistanceKm.toLocaleString()} km</p>
              <p>{neo.isPotentiallyHazardous ? 'Potentially Hazardous' : 'Not Hazardous'}</p>
              <a href={neo.nasaJplUrl} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline">Learn More</a>
            </li>
          ))}
        </ul>
      </ScrollArea>
    </div>
  );
};

export default NEOList;
