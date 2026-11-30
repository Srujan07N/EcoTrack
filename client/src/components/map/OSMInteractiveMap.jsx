import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Filter, Layers, MapPin, Eye, AlertTriangle } from 'lucide-react';

const CATEGORY_COLORS = {
  'Illegal Waste Dumping': '#D97706', // amber
  'Industrial Effluents / Water Pollution': '#2563EB', // blue
  'Plastic Litter Hotspot': '#0D9488', // teal
  'Open Burning / Air Pollution': '#EA580C', // orange
  'Unauthorized Tree Cutting': '#16A34A', // green
  'Hazardous Chemical Spill': '#DC2626', // red
  'Sewage Overflow': '#7C3AED' // purple
};

export default function OSMInteractiveMap({
  reports = [],
  onSelectReport,
  height = '560px',
  center = [12.9716, 77.5946],
  zoom = 12,
  showCurrentLocationRoutes = false
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersGroupRef = useRef(null);

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [currentLocation, setCurrentLocation] = useState(null);

  useEffect(() => {
    if (!showCurrentLocationRoutes || !navigator.geolocation) return undefined;
    navigator.geolocation.getCurrentPosition((position) => setCurrentLocation({ lat: position.coords.latitude, lng: position.coords.longitude }), () => {});
    return undefined;
  }, [showCurrentLocationRoutes]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const map = L.map(mapContainerRef.current, {
      center: center,
      zoom: zoom,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map);

    layersGroupRef.current = L.featureGroup().addTo(map);
    mapInstanceRef.current = map;

    // ResizeObserver for reliable resizing when sidebar collapses/expands or window resizes
    let resizeObserver = null;
    if (window.ResizeObserver && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (mapInstanceRef.current) {
          mapInstanceRef.current.invalidateSize();
        }
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      if (resizeObserver) resizeObserver.disconnect();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Update Layers when reports or filters change
  useEffect(() => {
    const map = mapInstanceRef.current;
    const group = layersGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    const filtered = reports.filter(r => {
      if (selectedCategory !== 'All' && r.category !== selectedCategory) return false;
      if (selectedStatus !== 'All' && r.status !== selectedStatus) return false;
      return true;
    });

    let cancelled = false;
    const routeLayer = L.layerGroup().addTo(group);
    const distanceKm = (lat, lng) => {
      if (!currentLocation) return null;
      const toRad = (value) => value * Math.PI / 180;
      const dLat = toRad(lat - currentLocation.lat);
      const dLng = toRad(lng - currentLocation.lng);
      const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(currentLocation.lat)) * Math.cos(toRad(lat)) * Math.sin(dLng / 2) ** 2;
      return (6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
    };

    filtered.forEach(report => {
      const lat = report.location?.lat;
      const lng = report.location?.lng;
      if (!lat || !lng) return;

      const color = CATEGORY_COLORS[report.category] || '#176B4D';

      // Custom SVG Pin Icon
      const customIcon = L.divIcon({
        className: 'custom-map-marker',
        html: `
          <div style="
            background-color: ${color};
            width: 28px;
            height: 28px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            border: 2px solid #FFFFFF;
            box-shadow: 0 2px 6px rgba(0,0,0,0.3);
          ">
            <div style="
              width: 8px;
              height: 8px;
              background-color: #FFFFFF;
              border-radius: 50%;
              transform: rotate(45deg);
            "></div>
          </div>
        `,
        iconSize: [28, 28],
        iconAnchor: [14, 28],
        popupAnchor: [0, -28]
      });

      // Marker
      const marker = L.marker([lat, lng], { icon: customIcon });

      // Popup Content
      const popupHtml = `
        <div style="font-family: inherit; font-size: 13px; min-width: 220px; max-width: 280px; padding: 4px;">
          <div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px;">
            <span style="
              background-color: ${color}20; 
              color: ${color}; 
              font-size: 11px; 
              font-weight: 600; 
              padding: 2px 6px; 
              border-radius: 4px;
              border: 1px solid ${color}40;
            ">
              ${report.category}
            </span>
            <span style="font-size: 11px; font-weight: 600; color: #5C6B64;">
              ${report.severity}
            </span>
          </div>

          <div style="font-weight: 600; font-size: 13px; line-height: 1.3; color: #18231F; margin-bottom: 4px;">
            ${report.title}
          </div>

          <div style="font-size: 11px; color: #5C6B64; margin-bottom: 8px; display: flex; align-items: center; gap: 4px;">
            <span>📍 ${report.location?.ward || ''} — ${report.location?.address?.substring(0, 45) || ''}...</span>
          </div>

          ${report.images && report.images.length > 0 ? `
            <img src="${report.images[0]}" style="width: 100%; height: 90px; object-fit: cover; border-radius: 4px; margin-bottom: 8px;" />
          ` : ''}

          <div style="display: flex; align-items: center; justify-content: space-between; padding-top: 6px; border-top: 1px solid #E2E8E4;">
            <span style="font-size: 11px; font-weight: 500; color: #18231F;">
              Status: <strong>${report.status}</strong>
            </span>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectReport?.(report);
      });
      group.addLayer(marker);
      if (showCurrentLocationRoutes && currentLocation) {
        const distance = distanceKm(lat, lng);
        marker.bindTooltip(distance ? `${distance} km from current location` : 'Route to task', { direction: 'top', offset: [0, -28] });
      }

      // Render Polygons if present
      if (report.geoGeometry?.type === 'Polygon' && Array.isArray(report.geoGeometry.coordinates)) {
        const polyCoords = report.geoGeometry.coordinates;
        if (polyCoords.length >= 3) {
          const polygon = L.polygon(polyCoords, {
            color: color,
            weight: 2,
            opacity: 0.85,
            fillColor: color,
            fillOpacity: 0.22,
            dashArray: '5, 5'
          });
          polygon.bindPopup(`<strong>Area Demarcation:</strong><br/>${report.title}`);
          group.addLayer(polygon);
        }
      }

      // Render Polyline if present
      if (report.geoGeometry?.type === 'LineString' && Array.isArray(report.geoGeometry.coordinates)) {
        const lineCoords = report.geoGeometry.coordinates;
        if (lineCoords.length >= 2) {
          const polyline = L.polyline(lineCoords, {
            color: color,
            weight: 4,
            opacity: 0.85
          });
          polyline.bindPopup(`<strong>Stretch Line:</strong><br/>${report.title}`);
          group.addLayer(polyline);
        }
      }
    });

    if (showCurrentLocationRoutes && currentLocation) {
      routeLayer.addLayer(L.circleMarker([currentLocation.lat, currentLocation.lng], { radius: 8, color: '#2563EB', fillColor: '#60A5FA', fillOpacity: 1, weight: 3 }).bindPopup('Your current location'));
      filtered.slice(0, 10).forEach(async (report) => {
        const lat = report.location?.lat;
        const lng = report.location?.lng;
        if (!lat || !lng) return;
        let coordinates = [[currentLocation.lat, currentLocation.lng], [lat, lng]];
        try {
          const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${currentLocation.lng},${currentLocation.lat};${lng},${lat}?overview=full&geometries=geojson`);
          const result = await response.json();
          if (result.routes?.[0]?.geometry?.coordinates) coordinates = result.routes[0].geometry.coordinates.map(([routeLng, routeLat]) => [routeLat, routeLng]);
        } catch { /* straight-line fallback */ }
        if (!cancelled) L.polyline(coordinates, { color: '#2563EB', weight: 3, opacity: .7, dashArray: '8 7' }).bindTooltip(`${distanceKm(lat, lng)} km route to ${report.title}`).addTo(routeLayer);
      });
    }

    if (filtered.length > 0) {
      try {
        const bounds = group.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
        }
      } catch (e) {
        // Fallback
      }
    }
    return () => { cancelled = true; map.removeLayer(routeLayer); };
  }, [reports, selectedCategory, selectedStatus, currentLocation, showCurrentLocationRoutes]);

  return (
    <div className="card" style={{ overflow: 'hidden' }}>
      {/* Interactive Filter Bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px',
        padding: '12px 16px',
        borderBottom: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-surface)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', fontWeight: 600, color: 'var(--text-secondary)' }}>
            <Filter size={13} /> Filter:
          </span>

          <select
            className="form-control"
            style={{ width: 'auto', padding: '5px 10px', fontSize: '12px' }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All">All Categories ({reports.length})</option>
            {Object.keys(CATEGORY_COLORS).map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>

          <select
            className="form-control"
            style={{ width: 'auto', padding: '5px 10px', fontSize: '12px' }}
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Pending Verification">Pending Verification</option>
            <option value="Verified">Verified</option>
            <option value="Assigned">Assigned</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Review Requested">Review Requested</option>
            <option value="Reopened">Reopened</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', fontSize: '11px', color: 'var(--text-secondary)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#D97706' }}></span> Waste
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563EB' }}></span> Water
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#EA580C' }}></span> Air/Smoke
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16A34A' }}></span> Trees
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#DC2626' }}></span> Hazardous
          </span>
        </div>
      </div>

      {/* Map Viewport */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: height,
          zIndex: 1
        }}
      />
    </div>
  );
}
