import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { MapPin, Pentagon, Slash, RotateCcw, Check, Info } from 'lucide-react';

export default function OSMMapPicker({
  initialLat = 12.9716,
  initialLng = 77.5946,
  initialGeometry = null,
  onLocationChange,
  height = '360px'
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef({
    marker: null,
    polygon: null,
    polyline: null,
    tempMarkers: []
  });

  const [drawMode, setDrawMode] = useState(initialGeometry?.type ? initialGeometry.type.toLowerCase() : 'point'); // 'point' | 'polygon' | 'linestring'
  const [points, setPoints] = useState([]);
  const [currentCoords, setCurrentCoords] = useState({ lat: initialLat, lng: initialLng });
  const [isClosed, setIsClosed] = useState(false);

  const enrichLocation = async (location) => {
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&accept-language=en&lat=${location.lat}&lon=${location.lng}`, { headers: { 'Accept-Language': 'en' } });
      const result = await response.json();
      onLocationChange?.({
        ...location,
        address: result.display_name || '',
        pincode: result.address?.postcode || '',
        landmark: result.address?.road || result.address?.suburb || ''
      });
    } catch {
      onLocationChange?.(location);
    }
  };

  // Initialize Leaflet Map
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    // Fix leaflet default icon URLs
    delete L.Icon.Default.prototype._getIconUrl;
    L.Icon.Default.mergeOptions({
      iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
      iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
      shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
    });

    const map = L.map(mapContainerRef.current, {
      center: [initialLat, initialLng],
      zoom: 14,
      zoomControl: true
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);

    mapInstanceRef.current = map;

    // If initial point, place marker
    const marker = L.marker([initialLat, initialLng], { draggable: true }).addTo(map);
    marker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      const updated = { lat: Number(pos.lat.toFixed(6)), lng: Number(pos.lng.toFixed(6)) };
      setCurrentCoords(updated);
      if (onLocationChange) {
        enrichLocation({
          lat: updated.lat,
          lng: updated.lng,
          geoGeometry: { type: 'Point', coordinates: [updated.lat, updated.lng] }
        });
      }
    });
    layersRef.current.marker = marker;

    // ResizeObserver for container resizing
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

  // Handle Map Clicks according to Draw Mode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const handleMapClick = (e) => {
      const { lat, lng } = e.latlng;
      const formatted = [Number(lat.toFixed(6)), Number(lng.toFixed(6))];

      if (drawMode === 'point') {
        setCurrentCoords({ lat: formatted[0], lng: formatted[1] });
        if (layersRef.current.marker) {
          layersRef.current.marker.setLatLng([lat, lng]);
        } else {
          layersRef.current.marker = L.marker([lat, lng], { draggable: true }).addTo(map);
        }
        if (onLocationChange) {
          enrichLocation({
            lat: formatted[0],
            lng: formatted[1],
            geoGeometry: { type: 'Point', coordinates: formatted }
          });
        }
      } else if (drawMode === 'polygon' || drawMode === 'linestring') {
        if (isClosed) return; // shape finished

        const newPoints = [...points, formatted];
        setPoints(newPoints);
        setCurrentCoords({ lat: formatted[0], lng: formatted[1] });

        // Update visual line or polygon
        redrawShape(newPoints, drawMode, false);
      }
    };

    map.on('click', handleMapClick);
    return () => {
      map.off('click', handleMapClick);
    };
  }, [drawMode, points, isClosed]);

  // Redraw geometry helper
  const redrawShape = (pts, mode, closed) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear existing shapes
    if (layersRef.current.polygon) {
      map.removeLayer(layersRef.current.polygon);
      layersRef.current.polygon = null;
    }
    if (layersRef.current.polyline) {
      map.removeLayer(layersRef.current.polyline);
      layersRef.current.polyline = null;
    }
    // Clear temp vertex markers
    layersRef.current.tempMarkers.forEach(m => map.removeLayer(m));
    layersRef.current.tempMarkers = [];

    if (pts.length === 0) return;

    // Draw vertex dots
    pts.forEach((pt, idx) => {
      const dot = L.circleMarker(pt, {
        radius: 4,
        color: '#176B4D',
        fillColor: '#FFFFFF',
        fillOpacity: 1,
        weight: 2
      }).addTo(map);
      layersRef.current.tempMarkers.push(dot);
    });

    if (mode === 'polygon') {
      if (pts.length >= 3 && closed) {
        layersRef.current.polygon = L.polygon(pts, {
          color: '#176B4D',
          fillColor: '#176B4D',
          fillOpacity: 0.25,
          weight: 2,
          dashArray: '4, 4'
        }).addTo(map);
      } else if (pts.length >= 2) {
        layersRef.current.polyline = L.polyline(pts, {
          color: '#176B4D',
          weight: 2,
          dashArray: '4, 4'
        }).addTo(map);
      }
    } else if (mode === 'linestring' && pts.length >= 2) {
      layersRef.current.polyline = L.polyline(pts, {
        color: '#2563EB',
        weight: 3
      }).addTo(map);
    }

    // Set first point as primary coordinate
    const centerPt = pts[0];
    if (centerPt && onLocationChange) {
      onLocationChange({
        lat: centerPt[0],
        lng: centerPt[1],
        geoGeometry: {
          type: mode === 'polygon' ? 'Polygon' : (mode === 'linestring' ? 'LineString' : 'Point'),
          coordinates: pts
        }
      });
    }
  };

  // Switch mode
  const handleModeChange = (mode) => {
    setDrawMode(mode);
    setPoints([]);
    setIsClosed(false);

    const map = mapInstanceRef.current;
    if (!map) return;

    if (layersRef.current.polygon) map.removeLayer(layersRef.current.polygon);
    if (layersRef.current.polyline) map.removeLayer(layersRef.current.polyline);
    layersRef.current.tempMarkers.forEach(m => map.removeLayer(m));
    layersRef.current.tempMarkers = [];

    if (mode === 'point') {
      if (!layersRef.current.marker) {
        layersRef.current.marker = L.marker([currentCoords.lat, currentCoords.lng], { draggable: true }).addTo(map);
      }
      onLocationChange?.({
        lat: currentCoords.lat,
        lng: currentCoords.lng,
        geoGeometry: { type: 'Point', coordinates: [currentCoords.lat, currentCoords.lng] }
      });
    } else {
      if (layersRef.current.marker) {
        map.removeLayer(layersRef.current.marker);
        layersRef.current.marker = null;
      }
    }
  };

  // Complete polygon or line
  const handleCompleteShape = () => {
    if (drawMode === 'polygon' && points.length >= 3) {
      const closed = [...points, points[0]];
      setPoints(closed);
      setIsClosed(true);
      redrawShape(closed, 'polygon', true);
    } else if (drawMode === 'linestring' && points.length >= 2) {
      setIsClosed(true);
      redrawShape(points, 'linestring', true);
    }
  };

  // Reset drawing
  const handleReset = () => {
    setPoints([]);
    setIsClosed(false);
    redrawShape([], drawMode, false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {/* Interactive Tool Ribbon */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
        padding: '8px 12px',
        backgroundColor: 'var(--bg-subtle)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-sm)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
            Map Tool:
          </span>
          <button
            type="button"
            className={`btn btn-sm ${drawMode === 'point' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleModeChange('point')}
          >
            <MapPin size={13} /> Pin Point
          </button>
          <button
            type="button"
            className={`btn btn-sm ${drawMode === 'polygon' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleModeChange('polygon')}
          >
            <Pentagon size={13} /> Area Polygon
          </button>
          <button
            type="button"
            className={`btn btn-sm ${drawMode === 'linestring' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => handleModeChange('linestring')}
          >
            <Slash size={13} /> Stretch Line
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {(drawMode === 'polygon' || drawMode === 'linestring') && !isClosed && points.length >= 2 && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={handleCompleteShape}
              style={{ fontSize: '11px' }}
            >
              <Check size={13} /> Finish {drawMode === 'polygon' ? 'Boundary' : 'Line'} ({points.length} pts)
            </button>
          )}

          {points.length > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={handleReset}
              style={{ fontSize: '11px' }}
            >
              <RotateCcw size={12} /> Clear
            </button>
          )}

          <div style={{ fontSize: '11px', fontFamily: 'monospace', color: 'var(--text-secondary)' }}>
            {currentCoords.lat.toFixed(4)}, {currentCoords.lng.toFixed(4)}
          </div>
        </div>
      </div>

      {/* Guide prompt */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', color: 'var(--text-muted)' }}>
        <Info size={12} />
        {drawMode === 'point' && 'Click anywhere on OpenStreetMap to move marker pin, or drag the pin.'}
        {drawMode === 'polygon' && (isClosed ? 'Polygon area perimeter completed and saved.' : 'Click to add perimeter vertices around the dumping area. Click "Finish Boundary" when done.')}
        {drawMode === 'linestring' && (isClosed ? 'Line stretch completed and saved.' : 'Click consecutive points along the canal, stream, or street avenue.')}
      </div>

      {/* Map Surface */}
      <div
        ref={mapContainerRef}
        style={{
          width: '100%',
          height: height,
          borderRadius: 'var(--radius)',
          border: '1px solid var(--border-color)',
          overflow: 'hidden',
          zIndex: 1
        }}
      />
    </div>
  );
}
