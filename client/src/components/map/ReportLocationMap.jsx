import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function ReportLocationMap({ report, height = '280px' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const lat = Number(report?.location?.lat);
  const lng = Number(report?.location?.lng);

  useEffect(() => {
    if (!containerRef.current || !Number.isFinite(lat) || !Number.isFinite(lng)) return undefined;

    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
    });

    const map = L.map(containerRef.current, { center: [lat, lng], zoom: 15, zoomControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    L.marker([lat, lng]).addTo(layerRef.current).bindPopup(report.title || 'Reported location').openPopup();

    if (report.geoGeometry?.type === 'Polygon' && Array.isArray(report.geoGeometry.coordinates)) {
      L.polygon(report.geoGeometry.coordinates, {
        color: '#176B4D',
        fillColor: '#176B4D',
        fillOpacity: 0.2,
        weight: 2
      }).addTo(layerRef.current);
    }

    if (report.geoGeometry?.type === 'LineString' && Array.isArray(report.geoGeometry.coordinates)) {
      L.polyline(report.geoGeometry.coordinates, { color: '#2563EB', weight: 4 }).addTo(layerRef.current);
    }

    mapRef.current = map;
    const resizeObserver = window.ResizeObserver ? new ResizeObserver(() => map.invalidateSize()) : null;
    resizeObserver?.observe(containerRef.current);

    return () => {
      resizeObserver?.disconnect();
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [lat, lng, report?.geoGeometry, report?.title]);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return <div className="report-map-empty">Coordinates unavailable for this incident.</div>;
  }

  return <div ref={containerRef} className="report-location-map" style={{ height }} aria-label="Incident location map" />;
}
