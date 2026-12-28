import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Ruler, Trash2, AlertCircle } from 'lucide-react';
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

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center space-x-2">
          <MapPin className="h-4 w-4 text-green-600" />
          <span className="text-sm font-medium text-gray-700">
            {pincode ? `Location: ${pincode}` : 'Enter pincode to zoom to location'}
          </span>
          {isLoading && (
            <div className="inline-block animate-spin rounded-full h-4 w-4 border-b-2 border-green-600"></div>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {!pincode && (
            <button
              onClick={() => setTestPincode('680001')}
              className="flex items-center space-x-1 px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
            >
              Test: 680001
            </button>
          )}

          <button
            onClick={() => setIsDrawing(!isDrawing)}
            aria-pressed={isDrawing}
            className="flex items-center space-x-1 px-3 py-2 rounded-md transition-colors text-sm bg-green-600 text-white hover:bg-green-700"
          >
            <Ruler className="h-4 w-4" />
            <span>Draw Boundary</span>
          </button>
          

          
          {points.length > 0 && (
            <button
              onClick={clearPolygon}
              className="flex items-center space-x-1 px-3 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors text-sm"
            >
              <Trash2 className="h-4 w-4" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Error Display */}
      {mapError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="h-5 w-5 text-red-600" />
            <span className="text-red-800 font-medium">Map Loading Error</span>
          </div>
          <p className="text-red-700 text-sm mt-1">{mapError}</p>
          <button
            onClick={() => {
              setMapError(null);
              setGoogleKey(getGoogleMapsKey());
              setAttempt(attempt + 1);
            }}
            className="mt-2 px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Map Container */}
      <div className="relative">
        <div className="h-96 w-full overflow-hidden rounded-lg border border-gray-300 shadow-lg">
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

        {/* Area Display Overlay */}
        {fieldData.area > 0 && (
          <div className="absolute top-4 right-4 z-10 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
            <div className="text-sm font-medium text-gray-700 mb-1">Farm Area</div>
            <div className="text-2xl font-bold text-green-600">{fieldData.area}</div>
            <div className="text-xs text-gray-500">hectares</div>
            <div className="text-xs text-gray-500 mt-1">
              {fieldData.coordinates.length} boundary points
            </div>
          </div>
        )}
      </div>

      {/* Field Coordinates Display */}
      {fieldData.coordinates.length > 0 && (
        <div className="bg-gradient-to-br from-green-50 to-emerald-50 border border-green-200 rounded-xl p-6 shadow-lg">
          <div className="flex items-center space-x-2 mb-4">
            <div className="p-2 bg-green-600 rounded-lg">
              <MapPin className="h-5 w-5 text-white" />
            </div>
            <h4 className="text-xl font-semibold text-green-900">Field Boundary Data</h4>
          </div>
          
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="bg-white rounded-lg p-4 shadow-md border border-green-100">
              <div className="text-center">
                <p className="text-sm text-gray-600 mb-2">Total Area</p>
                <div className="space-y-1">
                  <div>
                    <span className="text-lg font-bold text-green-700">{fieldData.area.toFixed(2)}</span>
                    <span className="text-xs text-gray-500 ml-1">hectares</span>
                  </div>
                  <div>
                    <span className="text-md font-semibold text-blue-600">{(fieldData.area * 2.471).toFixed(2)}</span>
                    <span className="text-xs text-gray-500 ml-1">acres</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 shadow-md border border-green-100">
              <div className="text-center">
                <p className="text-sm text-gray-600">Boundary Points</p>
                <p className="text-3xl font-bold text-indigo-700">{fieldData.coordinates.length}</p>
                <p className="text-xs text-gray-500">coordinates</p>
              </div>
            </div>
            
            <div className="bg-white rounded-lg p-4 shadow-md border border-green-100">
              <div>
                <p className="text-sm text-gray-600">Center Point</p>
                <p className="text-sm font-mono text-gray-800">{fieldData.centerLat.toFixed(6)}</p>
                <p className="text-sm font-mono text-gray-800">{fieldData.centerLng.toFixed(6)}</p>
                <p className="text-xs text-gray-500 mt-1">{[pincode, state].filter(Boolean).join(', ')}</p>
              </div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="flex flex-wrap gap-3 mb-6">
            <button
              onClick={() => {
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
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors shadow-md"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>Copy All Data</span>
            </button>
            
            <button
              onClick={() => {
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
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <span>Export JSON</span>
            </button>
            
            <button
              onClick={() => {
                const kmlCoords = fieldData.coordinates.map(coord => `${coord[1].toFixed(6)},${coord[0].toFixed(6)},0`).join(' ');
                const kmlData = `<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2">\n  <Document>\n    <name>Farm Field Boundary</name>\n    <Placemark>\n      <name>Field Area</name>\n      <Polygon>\n        <outerBoundaryIs>\n          <LinearRing>\n            <coordinates>${kmlCoords}</coordinates>\n          </LinearRing>\n        </outerBoundaryIs>\n      </Polygon>\n    </Placemark>\n  </Document>\n</kml>`;
                const blob = new Blob([kmlData], { type: 'application/vnd.google-earth.kml+xml' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `farm-field-${pincode}.kml`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors shadow-md"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2V7zm0 0a2 2 0 012-2h6l2 2h6a2 2 0 012 2M7 13h10m-5-5v10" />
              </svg>
              <span>Download KML</span>
            </button>
          </div>
          
          {/* Detailed Coordinates Table */}
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-4 py-3">
              <div className="flex items-center justify-between">
                <h5 className="text-lg font-semibold text-white">Boundary Coordinates</h5>
                <div className="bg-white/20 rounded-full px-3 py-1">
                  <span className="text-white text-sm font-medium">{fieldData.coordinates.length} Points</span>
                </div>
              </div>
            </div>
            
            <div className="max-h-80 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Point</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Latitude</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Longitude</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">DMS Format</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {fieldData.coordinates.map((coord, index) => {
                    const latDMS = convertToDMS(coord[0], 'lat');
                    const lngDMS = convertToDMS(coord[1], 'lng');
                    return (
                      <tr key={index} className="hover:bg-green-50 transition-colors">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                              <span className="text-green-700 text-sm font-semibold">{index + 1}</span>
                            </div>
                            <span className="text-sm font-medium text-gray-900">Point {index + 1}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-sm font-mono text-gray-900">{coord[0].toFixed(6)}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="text-sm font-mono text-gray-900">{coord[1].toFixed(6)}</span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="text-xs text-gray-600">
                            <div>{latDMS}</div>
                            <div>{lngDMS}</div>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-900 mb-2">How to map your farm:</h4>
        <ol className="text-sm text-blue-800 space-y-1">
          <li>1. Enter your pincode above to zoom to your location</li>
          <li>2. Wait for the map to load completely</li>
          <li>3. Click "Draw Boundary" to start marking your farm area</li>
          <li>4. Click on the map to create boundary points</li>
          <li>5. Double-click to complete the polygon</li>
          <li>6. Drag points to adjust the boundary as needed</li>
        </ol>
      </div>
    </div>
  );
};

export default FarmBoundaryMap;