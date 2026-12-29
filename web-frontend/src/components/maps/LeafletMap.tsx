import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LatLng } from '../../lib/geo';

export interface MapPoint {
  position: LatLng;
  label: string;
}

interface LeafletMapProps {
  center: LatLng;
  zoom: number;
  label: string;
  markers?: MapPoint[];
  polygon?: LatLng[];
  onClick?: (point: LatLng) => void;
  onDoubleClick?: () => void;
  onMovePoint?: (index: number, point: LatLng) => void;
}

// Shared empty list, so a map without markers is not redrawn on every render
const NONE: never[] = [];

const dot = L.divIcon({
  className: '',
  html: '<div style="width:14px;height:14px;border-radius:50%;background:#9A4536;border:2px solid #fff;box-shadow:0 0 3px #0008"></div>',
  iconSize: [14, 14],
  iconAnchor: [7, 7],
});

/** OpenStreetMap, no key needed */
export const LeafletMap = ({ center, zoom, label, markers = NONE, polygon = NONE, onClick, onDoubleClick, onMovePoint }: LeafletMapProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const isEditable = Boolean(onMovePoint);
  const handlers = useRef({ onClick, onDoubleClick, onMovePoint });
  handlers.current = { onClick, onDoubleClick, onMovePoint };

  useEffect(() => {
    const map = L.map(containerRef.current!, { scrollWheelZoom: false, doubleClickZoom: false }).setView(center, zoom);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    map.on('click', (event) => handlers.current.onClick?.([event.latlng.lat, event.latlng.lng]));
    map.on('dblclick', () => handlers.current.onDoubleClick?.());
    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; later changes of the centre are handled below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    mapRef.current?.setView(center, zoom);
  }, [center[0], center[1], zoom]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;
    layer.clearLayers();
    markers.forEach(({ position, label: text }) => {
      const popup = document.createElement('span');
      popup.textContent = text;
      L.marker(position, { icon: dot, title: text }).bindPopup(popup).addTo(layer);
    });
    if (polygon.length > 1) L.polygon(polygon, { color: '#9A4536', weight: 3, fillOpacity: 0.3 }).addTo(layer);
    polygon.forEach((point, index) => {
      const marker = L.marker(point, { icon: dot, draggable: isEditable, title: `Point ${index + 1}` }).addTo(layer);
      marker.on('dragend', () => {
        const { lat, lng } = marker.getLatLng();
        handlers.current.onMovePoint?.(index, [lat, lng]);
      });
    });
  }, [markers, polygon, isEditable]);

  return <div ref={containerRef} role="application" aria-label={label} className="z-0 h-full w-full bg-[#F2F3F4]" />;
};
