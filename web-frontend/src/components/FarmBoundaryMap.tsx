import React, { useEffect, useRef, useState } from 'react';
import { Loading } from './shared/Loading';
import { Notice } from './shared/Notice';
import { distanceKm, LatLng, polygonAreaHectares } from '../lib/geo';
import { getGoogleMapsKey } from '../lib/providerKeys';
import { errorMessage } from '../services/api';
import { getPlace } from '../services/pincodeApi';
import { GoogleSatelliteMap } from './maps/GoogleSatelliteMap';
import { LeafletMap } from './maps/LeafletMap';

interface FarmBoundaryMapProps {
  pincode: string;
  onAreaCalculated: (area: number, coordinates: Array<[number, number]>) => void;
}

interface FieldData {
  area: number;
  coordinates: Array<[number, number]>;
  centerLat: number;
  centerLng: number;
}

const INDIA_CENTER: LatLng = [22.5, 79];

const FarmBoundaryMap: React.FC<FarmBoundaryMapProps> = ({ pincode, onAreaCalculated }) => {
  const [points, setPoints] = useState<LatLng[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  // Set by the "Test" button to try the map before a pincode is entered
  const [testPincode, setTestPincode] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [center, setCenter] = useState<LatLng>(INDIA_CENTER);
  const [zoom, setZoom] = useState(5);
  const [state, setState] = useState('');
  const [mapError, setMapError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  // Falls back to OpenStreetMap when there is no key or Google rejects it
  const [googleKey, setGoogleKey] = useState(getGoogleMapsKey);

  const fieldData: FieldData = {
    area: parseFloat(polygonAreaHectares(points).toFixed(2)),
    coordinates: points,
    centerLat: points.length ? points.reduce((sum, point) => sum + point[0], 0) / points.length : 0,
    centerLng: points.length ? points.reduce((sum, point) => sum + point[1], 0) / points.length : 0,
  };

  // Function to convert decimal degrees to DMS (Degrees Minutes Seconds)
  const convertToDMS = (coord: number, type: 'lat' | 'lng'): string => {
    const absolute = Math.abs(coord);
    const degrees = Math.floor(absolute);
    const minutesFloat = (absolute - degrees) * 60;
    const minutes = Math.floor(minutesFloat);
    const seconds = ((minutesFloat - minutes) * 60).toFixed(2);
    
    const direction = type === 'lat' 
      ? (coord >= 0 ? 'N' : 'S')
      : (coord >= 0 ? 'E' : 'W');
    
    return `${degrees}° ${minutes}' ${seconds}" ${direction}`;
  };

  useEffect(() => {
    const wanted = pincode || testPincode;
    if (wanted.length !== 6) return;
    setIsLoading(true);
    setMapError(null);
    getPlace(wanted)
      .then((place) => {
        setCenter([place.lat, place.lng]);
        setZoom(16);
        setState(place.state);
      })
      .catch((error) => setMapError(errorMessage(error, `Location not found for pincode ${wanted}.`)))
      .finally(() => setIsLoading(false));
  }, [pincode, testPincode, attempt]);

  // The newest points, also between two quick clicks before the page is redrawn
  const pointsRef = useRef<LatLng[]>([]);

  const updatePoints = (next: LatLng[]) => {
    pointsRef.current = next;
    setPoints(next);
    onAreaCalculated(parseFloat(polygonAreaHectares(next).toFixed(2)), next);
  };

  const addPoint = (point: LatLng) => {
    const last = pointsRef.current[pointsRef.current.length - 1];
    // The second click of a double-click lands on the same spot
    const isRepeat = last && distanceKm(last, point) < 0.001;
    if (isDrawing && !isRepeat) updatePoints([...pointsRef.current, point]);
  };

  const movePoint = (index: number, point: LatLng) =>
    updatePoints(pointsRef.current.map((old, i) => (i === index ? point : old)));

  const finishDrawing = () => setIsDrawing(false);

  const clearPolygon = () => updatePoints([]);

  const copyAll = () => {
    const coordText = fieldData.coordinates.map((coord, index) => 
      `Point ${(index + 1).toString().padStart(2, '0')}: ${coord[0].toFixed(6)}, ${coord[1].toFixed(6)}`
    ).join('\n');
    const fullData = `Farm Field Coordinates\n` +
      `Area: ${fieldData.area} hectares (${(fieldData.area * 2.471).toFixed(2)} acres)\n` +
      `Center: ${fieldData.centerLat.toFixed(6)}, ${fieldData.centerLng.toFixed(6)}\n` +
      `Location: ${pincode}, ${state}\n\n` +
      `Boundary Coordinates:\n${coordText}`;
    navigator.clipboard.writeText(fullData);
    alert('Complete field data copied to clipboard!');
  };

  const exportJson = () => {
    const data = {
      fieldInfo: {
        area: { hectares: fieldData.area, acres: +(fieldData.area * 2.471).toFixed(2) },
        location: { pincode, state, country: 'India' },
        center: { latitude: fieldData.centerLat, longitude: fieldData.centerLng },
        boundaryPoints: fieldData.coordinates.length
      },
      coordinates: fieldData.coordinates.map((coord, index) => ({
        point: index + 1,
        latitude: +coord[0].toFixed(6),
        longitude: +coord[1].toFixed(6)
      })),
      timestamp: new Date().toISOString()
    };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `farm-field-${pincode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadKml = () => {
    const kmlCoords = fieldData.coordinates.map(coord => `${coord[1].toFixed(6)},${coord[0].toFixed(6)},0`).join(' ');
    const kmlData = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n    <name>Farm Field Boundary</name>\n    <Placemark>\n      <name>Field Area</name>\n      <Polygon>\n        <outerBoundaryIs>\n          <LinearRing>\n            <coordinates>${kmlCoords}</coordinates>\n          </LinearRing>\n        </outerBoundaryIs>\n      </Polygon>\n    </Placemark>\n  </Document>\n</kml>`;
    const blob = new Blob([kmlData], { type: 'application/vnd.google-earth.kml+xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `farm-field-${pincode}.kml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="font-medium">{pincode ? `Location: ${pincode}` : 'Enter pincode to zoom to location'}</span>
          {isLoading && <Loading>Loading</Loading>}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {!pincode && <button onClick={() => setTestPincode('680001')} className="btn-outline">Test: 680001</button>}
          <button onClick={() => setIsDrawing(!isDrawing)} aria-pressed={isDrawing} className={isDrawing ? 'btn-outline bg-brick-wash' : 'btn-primary'}>Draw Boundary</button>
          {points.length > 0 && <button onClick={clearPolygon} className="btn-outline">Clear</button>}
        </div>
      </div>

      {mapError && (
        <Notice>
          <p className="font-semibold">Map Loading Error</p>
          <p>{mapError}</p>
          <button
            onClick={() => {
              setMapError(null);
              setGoogleKey(getGoogleMapsKey());
              setAttempt(attempt + 1);
            }}
            className="btn-outline mt-2"
          >
            Retry
          </button>
        </Notice>
      )}

      <div className="h-96 w-full overflow-hidden border border-ink">
        {googleKey ? (
          <GoogleSatelliteMap
            apiKey={googleKey}
            center={center}
            zoom={zoom}
            polygon={points}
            onClick={addPoint}
            onDoubleClick={finishDrawing}
            onMovePoint={movePoint}
            onError={(message) => {
              setMapError(`${message} Showing OpenStreetMap instead.`);
              setGoogleKey('');
            }}
          />
        ) : (
          <LeafletMap label="Map of your farm" center={center} zoom={zoom} polygon={points} onClick={addPoint} onDoubleClick={finishDrawing} onMovePoint={movePoint} />
        )}
      </div>

      {fieldData.area > 0 && (
        <p className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-stone">Farm Area</span>
          <span className="font-display text-[26px] font-medium leading-tight">{fieldData.area}</span>
          <span>hectares, {fieldData.coordinates.length} boundary points</span>
        </p>
      )}

      {fieldData.coordinates.length > 0 && (
        <section>
          <h4 className="font-display text-2xl font-medium">Field Boundary Data</h4>
          <dl className="mt-3 grid border-y border-rule sm:grid-cols-3">
            <div className="py-3">
              <dt className="text-stone">Total Area</dt>
              <dd><span className="font-display text-[22px] font-medium">{fieldData.area.toFixed(2)}</span> hectares</dd>
              <dd>{(fieldData.area * 2.471).toFixed(2)} acres</dd>
            </div>
            <div className="border-rule py-3 max-sm:border-t sm:border-l sm:pl-4">
              <dt className="text-stone">Boundary Points</dt>
              <dd><span className="font-display text-[22px] font-medium">{fieldData.coordinates.length}</span> coordinates</dd>
            </div>
            <div className="border-rule py-3 max-sm:border-t sm:border-l sm:pl-4">
              <dt className="text-stone">Center Point</dt>
              <dd className="tabular-nums">{fieldData.centerLat.toFixed(6)}, {fieldData.centerLng.toFixed(6)}</dd>
              <dd className="text-stone">{[pincode, state].filter(Boolean).join(', ')}</dd>
            </div>
          </dl>

          <div className="my-4 flex flex-wrap gap-2.5">
            <button onClick={copyAll} className="btn-outline">Copy All Data</button>
            <button onClick={exportJson} className="btn-outline">Export JSON</button>
            <button onClick={downloadKml} className="btn-outline">Download KML</button>
          </div>

          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-2">
            <h5 className="section-title">Boundary Coordinates</h5>
            <span className="text-stone">{fieldData.coordinates.length} Points</span>
          </div>
          <div className="max-h-80 overflow-auto">
            <table className="table-ruled">
              <thead><tr><th>Point</th><th>Latitude</th><th>Longitude</th><th>DMS Format</th></tr></thead>
              <tbody className="tabular-nums">
                {fieldData.coordinates.map((coord, index) => (
                  <tr key={index}>
                    <td className="whitespace-nowrap font-medium">Point {index + 1}</td>
                    <td>{coord[0].toFixed(6)}</td>
                    <td>{coord[1].toFixed(6)}</td>
                    <td className="whitespace-nowrap text-stone">{convertToDMS(coord[0], 'lat')}, {convertToDMS(coord[1], 'lng')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="border-t border-rule pt-4">
        <h4 className="mb-2 font-semibold">How to map your farm:</h4>
        <ol className="list-decimal space-y-1 pl-5 leading-normal">
          <li>Enter your pincode above to zoom to your location</li>
          <li>Wait for the map to load completely</li>
          <li>Click "Draw Boundary" to start marking your farm area</li>
          <li>Click on the map to create boundary points</li>
          <li>Double-click to complete the polygon</li>
          <li>Drag points to adjust the boundary as needed</li>
        </ol>
      </section>
    </div>
  );
};

export default FarmBoundaryMap;
