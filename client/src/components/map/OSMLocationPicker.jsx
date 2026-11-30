import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

export default function OSMLocationPicker({ initialLat = 12.9716, initialLng = 77.5946, onLocationChange, height = '240px' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
    });
    const map = L.map(containerRef.current, { center: [initialLat, initialLng], zoom: 15, zoomControl: true });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap contributors', maxZoom: 19 }).addTo(map);
    const marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(map);
    mapRef.current = map;
    markerRef.current = marker;

    const resolve = async (lat, lng) => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&lat=${lat}&lon=${lng}`, { headers: { 'Accept-Language': 'en' } });
        const result = await response.json();
        onLocationChange?.({ lat, lng, address: result.display_name || '', landmark: result.address?.road || result.address?.suburb || '', pincode: result.address?.postcode || '' });
      } catch {
        onLocationChange?.({ lat, lng });
      }
    };
    const move = (event) => {
      const point = event.target.getLatLng();
      resolve(Number(point.lat.toFixed(6)), Number(point.lng.toFixed(6)));
    };
    marker.on('dragend', move);
    map.on('click', (event) => {
      const lat = Number(event.latlng.lat.toFixed(6));
      const lng = Number(event.latlng.lng.toFixed(6));
      marker.setLatLng([lat, lng]);
      resolve(lat, lng);
    });
    const resizeObserver = window.ResizeObserver ? new ResizeObserver(() => map.invalidateSize()) : null;
    resizeObserver?.observe(containerRef.current);
    return () => { resizeObserver?.disconnect(); map.remove(); mapRef.current = null; markerRef.current = null; };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    mapRef.current.setView([initialLat, initialLng], 15);
    markerRef.current.setLatLng([initialLat, initialLng]);
  }, [initialLat, initialLng]);

  return <div ref={containerRef} className="waste-location-map" style={{ height }} aria-label="Pickup location map" />;
}
