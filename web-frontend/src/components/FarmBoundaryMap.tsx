import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Ruler, Trash2, AlertCircle } from 'lucide-react';

// API Configuration
const API_CONFIG = {
  GOOGLE_MAPS_API_KEY: 'AIzaSyDBp1eLaRUJW_nOULzeyqmkG--bTAaY-Qw',
  OPENWEATHER_API_KEY: '65bfebec8ffbd999fa2440866bf57def'
};

declare global {
  interface Window {
    google: any;
    initFarmMap: () => void;
  }
}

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

const FarmBoundaryMap: React.FC<FarmBoundaryMapProps> = ({ pincode, onAreaCalculated }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [drawingManager, setDrawingManager] = useState<any>(null);
  const [currentPolygon, setCurrentPolygon] = useState<any>(null);
  const [isMapLoaded, setIsMapLoaded] = useState(false);
  const [mapError, setMapError] = useState<string | null>(null);
  const [fieldData, setFieldData] = useState<FieldData>({
    area: 0,
    coordinates: [],
    centerLat: 0,
    centerLng: 0
  });
  const [isLoading, setIsLoading] = useState(false);

  // Kerala center coordinates
  const KERALA_CENTER = { lat: 10.8505, lng: 76.2711 };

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
    const timer = setTimeout(() => {
      loadGoogleMaps();
    }, 100);
    
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (map && pincode && pincode.length === 6) {
      searchByPincode();
    }
  }, [map, pincode]);

  const loadGoogleMaps = () => {
    // Check if Google Maps is already loaded
    if (window.google && window.google.maps) {
      console.log('Google Maps already loaded');
      initMap();
      return;
    }

    // Check if script is already being loaded
    const existingScript = document.querySelector('script[src*="maps.googleapis.com"]');
    if (existingScript) {
      console.log('Google Maps script already exists, waiting for load');
      existingScript.addEventListener('load', initMap);
      existingScript.addEventListener('error', () => {
        setMapError('Failed to load Google Maps script.');
      });
      return;
    }

    try {
      console.log('Loading Google Maps script...');
      // Use API key from config
      const apiKey = API_CONFIG.GOOGLE_MAPS_API_KEY;
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=drawing,geometry&callback=initFarmMap`;
      script.async = true;
      script.defer = true;
      
      script.onload = () => {
        console.log('Google Maps script loaded successfully');
      };
      
      script.onerror = (error) => {
        console.error('Failed to load Google Maps script:', error);
        setMapError('Failed to load Google Maps. Please check your internet connection.');
      };
      
      // Set up global callback
      window.initFarmMap = initMap;
      
      document.head.appendChild(script);
    } catch (error) {
      console.error('Error creating Google Maps script:', error);
      setMapError('Error loading Google Maps script.');
    }
  };

  const initMap = () => {
    console.log('Initializing Google Maps...');
    
    if (!mapRef.current) {
      console.error('Map container not found');
      setMapError('Map container not found. Please refresh the page.');
      return;
    }

    if (!window.google || !window.google.maps) {
      console.error('Google Maps API not loaded');
      setMapError('Google Maps API not loaded properly.');
      return;
    }

    try {
      console.log('Creating map instance...');
      
      // Initialize map centered on Kerala
      const mapInstance = new window.google.maps.Map(mapRef.current, {
        center: KERALA_CENTER,
        zoom: 8,
        mapTypeId: 'hybrid', // Changed to hybrid for better visibility
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        zoomControl: true,
        gestureHandling: 'cooperative'
      });

      console.log('Map instance created, setting up drawing manager...');

      // Setup drawing manager
      const drawingManagerInstance = new window.google.maps.drawing.DrawingManager({
        drawingMode: null,
        drawingControl: true,
        drawingControlOptions: {
          position: window.google.maps.ControlPosition.TOP_CENTER,
          drawingModes: ['polygon']
        },
        polygonOptions: {
          fillColor: '#10B981',
          fillOpacity: 0.4,
          strokeWeight: 3,
          strokeColor: '#059669',
          editable: true,
          draggable: true
        }
      });

      drawingManagerInstance.setMap(mapInstance);

      // Listen for polygon complete
      window.google.maps.event.addListener(drawingManagerInstance, 'overlaycomplete', function(event: any) {
        console.log('Polygon completed:', event.type);
        
        if (event.type === 'polygon') {
          // Remove old polygon if exists
          if (currentPolygon) {
            currentPolygon.setMap(null);
          }
          
          const polygon = event.overlay;
          setCurrentPolygon(polygon);
          calculateFieldData(polygon);
          
          // Show field naming form
          
          // Disable drawing mode after one polygon
          drawingManagerInstance.setDrawingMode(null);
          
          // Add listeners for editing
          window.google.maps.event.addListener(polygon.getPath(), 'set_at', function() {
            calculateFieldData(polygon);
          });
          
          window.google.maps.event.addListener(polygon.getPath(), 'insert_at', function() {
            calculateFieldData(polygon);
          });
        }
      });

      setMap(mapInstance);
      setDrawingManager(drawingManagerInstance);
      setIsMapLoaded(true);
      setMapError(null);
      
      console.log('Google Maps initialized successfully');
    } catch (error) {
      console.error('Error initializing map:', error);
      setMapError('Error initializing the map. Please refresh the page and try again.');
    }
  };

  const calculateFieldData = (polygon: any) => {
    const path = polygon.getPath();
    const coordinates: Array<[number, number]> = [];
    let totalLat = 0, totalLng = 0;

    // Get all coordinates
    for (let i = 0; i < path.getLength(); i++) {
      const point = path.getAt(i);
      coordinates.push([point.lat(), point.lng()]);
      totalLat += point.lat();
      totalLng += point.lng();
    }

    // Calculate center
    const centerLat = totalLat / coordinates.length;
    const centerLng = totalLng / coordinates.length;

    // Calculate area in hectares
    const area = window.google.maps.geometry.spherical.computeArea(path) / 10000;

    // Update field data
    const newFieldData = {
      area: parseFloat(area.toFixed(2)),
      coordinates: coordinates,
      centerLat: parseFloat(centerLat.toFixed(6)),
      centerLng: parseFloat(centerLng.toFixed(6))
    };

    setFieldData(newFieldData);
    onAreaCalculated(newFieldData.area, newFieldData.coordinates);
  };

  const searchByPincode = async () => {
    if (!map || !pincode || pincode.length !== 6) {
      console.log('Cannot search: map not ready or invalid pincode');
      return;
    }

    console.log(`Searching for pincode: ${pincode}`);
    setIsLoading(true);
    
    // Use API key from config
    const apiKey = API_CONFIG.OPENWEATHER_API_KEY;
    const url = `https://api.openweathermap.org/data/2.5/weather?zip=${pincode},IN&appid=${apiKey}`;

    try {
      console.log('Fetching location data...');
      const response = await fetch(url);
      const data = await response.json();
      
      console.log('Weather API response:', data);
      
      if (data.coord) {
        const location = {
          lat: data.coord.lat,
          lng: data.coord.lon
        };
        
        console.log('Found location:', location);
        
        map.setCenter(location);
        map.setZoom(18); // Increased zoom for better detail
        
        // Add marker with custom icon
        const marker = new window.google.maps.Marker({
          position: location,
          map: map,
          title: `${data.name} - ${pincode}`,
          animation: window.google.maps.Animation.DROP
        });
        
        // Add info window
        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding: 10px;">
              <h3 style="margin: 0 0 5px 0; color: #059669;">${data.name}</h3>
              <p style="margin: 0; font-size: 14px;">Pincode: ${pincode}</p>
              <p style="margin: 0; font-size: 12px; color: #666;">Click on map to start drawing farm boundary</p>
            </div>
          `
        });
        
        marker.addListener('click', () => {
          infoWindow.open(map, marker);
        });
        
        // Auto open info window
        setTimeout(() => {
          infoWindow.open(map, marker);
        }, 1000);
        
      } else {
        console.error('No coordinates found in response:', data);
        setMapError(`Location not found for pincode ${pincode}. Please check the pincode and try again.`);
      }
    } catch (error) {
      console.error('Error fetching location:', error);
      setMapError('Error fetching location. Please check your internet connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const clearPolygon = () => {
    if (currentPolygon) {
      currentPolygon.setMap(null);
      setCurrentPolygon(null);
      setFieldData({
        area: 0,
        coordinates: [],
        centerLat: 0,
        centerLng: 0
      });
      onAreaCalculated(0, []);
    }
  };


  const startDrawing = () => {
    if (drawingManager) {
      drawingManager.setDrawingMode(window.google.maps.drawing.OverlayType.POLYGON);
    }
  };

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
          {/* Test pincode button for Kerala */}
          {!pincode && (
            <button
              onClick={() => {
                // Simulate pincode input for testing
                const testPincode = '680001'; // Thrissur, Kerala
                console.log('Test pincode button clicked - use this in parent component:', testPincode);
              }}
              className="flex items-center space-x-1 px-3 py-1 bg-blue-500 text-white rounded text-xs hover:bg-blue-600"
            >
              Test: 680001
            </button>
          )}
          
          <button
            onClick={startDrawing}
            disabled={!isMapLoaded}
            className={`flex items-center space-x-1 px-3 py-2 rounded-md transition-colors text-sm ${
              isMapLoaded 
                ? 'bg-green-600 text-white hover:bg-green-700' 
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            <Ruler className="h-4 w-4" />
            <span>Draw Boundary</span>
          </button>
          

          
          {currentPolygon && (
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
              loadGoogleMaps();
            }}
            className="mt-2 px-3 py-1 bg-red-600 text-white rounded text-sm hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      )}

      {/* Map Container */}
      <div className="relative">
        <div 
          ref={mapRef} 
          className="w-full h-96 rounded-lg border border-gray-300 shadow-lg bg-gray-100"
        />
        
        {/* Loading Overlay */}
        {!isMapLoaded && !mapError && (
          <div className="absolute inset-0 bg-gray-100 rounded-lg flex items-center justify-center">
            <div className="text-center">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mb-2"></div>
              <p className="text-gray-600">Loading interactive map...</p>
            </div>
          </div>
        )}
        
        {/* Area Display Overlay */}
        {fieldData.area > 0 && (
          <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg">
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
                <p className="text-xs text-gray-500 mt-1">{pincode}, Kerala</p>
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
                  `Location: ${pincode}, Kerala\n\n` +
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
                    location: { pincode, state: 'Kerala', country: 'India' },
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
                console.log('🌾 Farm Field Data:', JSON.stringify(data, null, 2));
                alert('Detailed field data exported to console! Check developer tools.');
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