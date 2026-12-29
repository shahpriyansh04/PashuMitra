import React, { useState } from 'react';

interface SimpleMapSelectorProps {
  onAreaCalculated: (area: number, coordinates: Array<[number, number]>) => void;
}

const SimpleMapSelector: React.FC<SimpleMapSelectorProps> = ({ onAreaCalculated }) => {
  const [selectedArea, setSelectedArea] = useState<string>('');
  const [manualCoordinates, setManualCoordinates] = useState<string>('');

  const handleAreaSubmit = () => {
    const area = parseFloat(selectedArea);
    if (area > 0) {
      // No boundary was drawn, so only the area is known. The form counts in hectares.
      onAreaCalculated(area / 2.471, []);
    }
  };

  return (
    <div>
      <p className="section-title">Simplified Farm Area Input</p>
      <p className="mb-5 text-stone">You can manually enter your farm area below.</p>

      <div className="space-y-4">
        <label className="block">
          <span className="field-label">Farm Area (in acres)</span>
          <input
            type="number"
            step="0.01"
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value)}
            className="field"
            placeholder="Enter farm area in acres"
          />
        </label>
        <label className="block">
          <span className="field-label">Farm Location Description (Optional)</span>
          <textarea
            value={manualCoordinates}
            onChange={(e) => setManualCoordinates(e.target.value)}
            className="field leading-normal"
            placeholder="e.g., Near village center, behind school, etc."
            rows={3}
          />
        </label>
        <button onClick={handleAreaSubmit} disabled={!selectedArea || parseFloat(selectedArea) <= 0} className="btn-primary">Set Farm Area</button>
      </div>

      <p className="mt-6 border-t border-rule pt-4 leading-normal text-stone">
        <span className="font-semibold text-ink">Note: </span>
        This simplified input will be used until the interactive map loads successfully.
        You can update this information later from your dashboard.
      </p>
    </div>
  );
};

export default SimpleMapSelector;
