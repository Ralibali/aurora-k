import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { isValidMapCoordinate, mapPopup } from '@/lib/map-content';
import 'leaflet/dist/leaflet.css';

interface Assignment {
  id: string;
  title: string;
  address: string;
  scheduled_start: string;
  scheduled_end?: string | null;
  status: string;
  geofence_lat?: number | null;
  geofence_lng?: number | null;
}

interface RouteMapProps {
  assignments: Assignment[];
}

// The number gives the order of the stops, so they all share one colour.
function createNumberedIcon(num: number): L.DivIcon {
  return L.divIcon({ className: 'map-stop', html: String(num), iconSize: [30, 30], iconAnchor: [15, 15], popupAnchor: [0, -16] });
}

export default function RouteMapLeaflet({ assignments }: RouteMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView([59.33, 18.07], 10);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Clear existing layers (markers + polylines)
    map.eachLayer((layer) => {
      if (layer instanceof L.Marker || layer instanceof L.Polyline) {
        map.removeLayer(layer);
      }
    });

    const positions: L.LatLngExpression[] = [];

    assignments.forEach((a, i) => {
      if (!isValidMapCoordinate(a.geofence_lat, a.geofence_lng)) return;

      const pos: L.LatLngExpression = [a.geofence_lat, a.geofence_lng];
      positions.push(pos);

      const marker = L.marker(pos, { icon: createNumberedIcon(i + 1) }).addTo(map);

      const time = new Date(a.scheduled_start).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' });
      marker.bindPopup(mapPopup(`${i + 1}. ${a.title}`, [a.address, time]));
    });

    // Draw route line between stops
    if (positions.length >= 2) {
      L.polyline(positions, {
        color: '#2f7fd1',
        weight: 3,
        opacity: 0.7,
        dashArray: '8, 8',
      }).addTo(map);
    }

    if (positions.length > 0) {
      const bounds = L.latLngBounds(positions);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [assignments]);

  return <div ref={containerRef} className="h-full w-full" />;
}
