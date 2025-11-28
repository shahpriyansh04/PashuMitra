import React, { useState } from 'react';
import { MapPin, Square } from 'lucide-react';

interface SimpleMapSelectorProps {
  onAreaCalculated: (area: number, coordinates: Array<[number, number]>) => void;
}

const SimpleMapSelector: React.FC<SimpleMapSelectorProps> = ({ onAreaCalculated }) => {
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [manualCoordinates, setManualCoordinates] = useState<string>('');

  const handleAreaSubmit = () => {
    const area = parseFloat(selectedArea);
    if (area > 0) {
      // Create simple rectangular coordinates as placeholder
      const lat = 10.8505; // Kerala center
      const lng = 76.2711;
      const offset = 0.001; // Small offset for rectangle
      
      const coordinates: Array<[number, number]> = [
        [lat - offset, lng - offset],
        [lat + offset, lng - offset],
        [lat + offset, lng + offset],
        [lat - offset, lng + offset]
      ];
      
      onAreaCalculated(area, coordinates);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-center space-x-2 mb-2">
          <MapPin className="h-5 w-5 text-yellow-600" />
          <span className="font-medium text-yellow-800">Simplified Farm Area Input</span>
        </div>
        <p className="text-yellow-700 text-sm">
          Interactive map is loading. You can manually enter your farm area below.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Farm Area (in acres)
          </label>
          <input
            type="number"
            step="0.01"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            placeholder="Enter farm area in acres"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Farm Location Description (Optional)
          </label>
          <textarea
            value={manualCoordinates}
            onChange={(e) => setManualCoordinates(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
            placeholder="e.g., Near village center, behind school, etc."
            rows={3}
          />
        </div>

        <button
          onClick={handleAreaSubmit}
          disabled={!selectedArea || parseFloat(selectedArea) <= 0}
          className="w-full flex items-center justify-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
        >
          <Square className="h-4 w-4" />
          <span>Set Farm Area</span>
        </button>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">Note:</h4>
        <p className="text-sm text-blue-800">
          This simplified input will be used until the interactive map loads successfully. 
          You can update this information later from your dashboard.
        </p>
      </div>
    </div>
  );
};

export default SimpleMapSelector;