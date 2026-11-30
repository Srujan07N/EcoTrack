import React, { useState, useEffect } from 'react';
import OSMInteractiveMap from '../../components/map/OSMInteractiveMap';
import { api } from '../../services/api';

export default function AdminMapView({ onSelectReport, refreshVersion = 0, showCurrentLocationRoutes = false }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getReports()
      .then(setReports)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [refreshVersion]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
          Geographical Issue Map & Polygon Boundaries
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Real-time OpenStreetMap visualization with GPS pins, contaminated area polygons, and riverbank/avenue stretch lines.
        </p>
      </div>

      <OSMInteractiveMap
        reports={reports}
        height="720px"
        onSelectReport={onSelectReport}
        showCurrentLocationRoutes={showCurrentLocationRoutes}
      />
    </div>
  );
}
