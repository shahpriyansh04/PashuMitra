import { useEffect, useRef } from 'react';
import { LatLng } from '../../lib/geo';

interface GoogleSatelliteMapProps {
  apiKey: string;
  center: LatLng;
  zoom: number;
  polygon: LatLng[];
  onClick: (point: LatLng) => void;
  onDoubleClick: () => void;
  onMovePoint: (index: number, point: LatLng) => void;
  onError: (message: string) => void;
}

let loading: Promise<void> | null = null;

function loadGoogleMaps(apiKey: string): Promise<void> {
  const win = window as any;
  if (win.google?.maps) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      win.initFarmMap = () => resolve();
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&loading=async&callback=initFarmMap`;
      script.async = true;
      script.onerror = () => {
        loading = null;
        script.remove();
        reject(new Error('Google Maps could not be loaded.'));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

/** Satellite view, needs a Google Maps key. Points are placed by clicking (Google removed its drawing tools). */
export const GoogleSatelliteMap = ({ apiKey, center, zoom, polygon, onClick, onDoubleClick, onMovePoint, onError }: GoogleSatelliteMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const shapesRef = useRef<any[]>([]);
  const handlers = useRef({ onClick, onDoubleClick, onMovePoint, onError });
  handlers.current = { onClick, onDoubleClick, onMovePoint, onError };

  const draw = () => {
    const maps = (window as any).google?.maps;
    if (!mapRef.current || !maps) return;
    const path = polygon.map(([lat, lng]) => ({ lat, lng }));
    shapesRef.current.forEach((shape) => shape.setMap(null));
    shapesRef.current = [
      new maps.Polygon({ map: mapRef.current, paths: path, fillColor: '#10B981', fillOpacity: 0.4, strokeWeight: 3, strokeColor: '#059669', clickable: false }),
      ...path.map((position, index) => {
        const marker = new maps.Marker({ map: mapRef.current, position, draggable: true, title: `Point ${index + 1}` });
        marker.addListener('dragend', () => handlers.current.onMovePoint(index, [marker.getPosition().lat(), marker.getPosition().lng()]));
        return marker;
      }),
    ];
  };

  useEffect(() => {
    let cancelled = false;
    // Google calls this when it rejects the key
    (window as any).gm_authFailure = () => handlers.current.onError('Google Maps did not accept the API key.');
    loadGoogleMaps(apiKey)
      .then(() => {
        if (cancelled || !containerRef.current) return;
        const { maps } = (window as any).google;
        mapRef.current = new maps.Map(containerRef.current, {
          center: { lat: center[0], lng: center[1] }, zoom, mapTypeId: 'hybrid', streetViewControl: false, gestureHandling: 'cooperative', disableDoubleClickZoom: true,
        });
        mapRef.current.addListener('click', (event: any) => handlers.current.onClick([event.latLng.lat(), event.latLng.lng()]));
        mapRef.current.addListener('dblclick', () => handlers.current.onDoubleClick());
        draw();
      })
      .catch((error: Error) => handlers.current.onError(error.message));
    return () => {
      cancelled = true;
    };
  }, [apiKey]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    mapRef.current?.setCenter({ lat: center[0], lng: center[1] });
    mapRef.current?.setZoom(zoom);
  }, [center[0], center[1], zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(draw, [polygon]);

  return <div ref={containerRef} aria-label="Satellite map of your farm" className="h-full w-full bg-slate-200" />;
};
