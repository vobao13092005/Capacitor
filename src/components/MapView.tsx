import { useEffect } from "react";
import L from "leaflet";
import type { GeoNote } from "../lib/storage";

interface MapViewProps {
  center: { lat: number; lng: number } | null;
  notes: GeoNote[];
  radiusMeters?: number;
}

export default function MapView({ center, notes, radiusMeters }: MapViewProps) {
  useEffect(() => {
    const map = L.map("map", { zoomControl: true });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19
    }).addTo(map);

    const fallback = { lat: 21.0278, lng: 105.8342 }; // Hà Nội
    const c = center ?? fallback;
    map.setView([c.lat, c.lng], 14);

    if (center) {
      L.marker([c.lat, c.lng]).addTo(map).bindPopup("Bạn đang ở đây");
      if (radiusMeters && radiusMeters > 0) {
        L.circle([c.lat, c.lng], { radius: radiusMeters }).addTo(map);
      }
    }

    notes.forEach(n => {
      L.marker([n.lat, n.lng]).addTo(map)
        .bindPopup(`<b>${n.title}</b><br/>${new Date(n.createdAt).toLocaleString()}`);
    });

    return () => {
      map.remove();
    };
  }, [center, notes, radiusMeters]);

  return <div id="map" className="leaflet-container" />;
}
