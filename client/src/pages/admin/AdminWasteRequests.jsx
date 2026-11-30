import React, { useState, useEffect } from 'react';
import { Trash2, Calendar, MapPin, Phone, CheckCircle, Clock, Eye, Navigation, X } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import ReportLocationMap from '../../components/map/ReportLocationMap';

export default function AdminWasteRequests({ refreshVersion = 0 }) {
  const { currentUser } = useAuth();
  const canAssign = currentUser?.role === 'admin';
  const [requests, setRequests] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);

  const fetchData = (silent = false) => {
    if (!silent) setLoading(true);
    Promise.all([
      api.getWasteRequests(),
      canAssign ? api.getWorkers() : Promise.resolve([])
    ])
      .then(([reqData, workerData]) => {
        setRequests(reqData);
        setWorkers(workerData);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchData(refreshVersion > 0);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((position) => setCurrentLocation({ lat: position.coords.latitude, lng: position.coords.longitude }), () => {});
    }
  }, [canAssign, refreshVersion]);

  const distanceKm = (request) => {
    if (!currentLocation || !request.location?.lat || !request.location?.lng) return null;
    const toRad = (value) => value * Math.PI / 180;
    const dLat = toRad(request.location.lat - currentLocation.lat);
    const dLng = toRad(request.location.lng - currentLocation.lng);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(currentLocation.lat)) * Math.cos(toRad(request.location.lat)) * Math.sin(dLng / 2) ** 2;
    return (6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1);
  };

  const suggestedWorkers = (request) => {
    const target = `${request.ward || ''} ${request.pickupAddress || ''}`.toLowerCase();
    return [...workers].sort((a, b) => {
      const score = (worker) => {
        const zone = (worker.assignedZone || '').toLowerCase();
        return (zone && (target.includes(zone) || zone.split(/[,/\s]+/).some((part) => part.length > 3 && target.includes(part))) ? 10 : 0) + (worker.workerStatus === 'Available' ? 3 : worker.workerStatus === 'On Duty' ? 2 : 0);
      };
      return score(b) - score(a);
    });
  };

  const handleStatusUpdate = async (id, status) => {
    try { await api.updateWasteRequest(id, { status }); fetchData(); } catch (error) { alert(error.message); }
  };

  const handleAssignWorker = async (id, workerId) => {
    const worker = workers.find(w => w._id === workerId);
    if (!worker) return;
    await api.updateWasteRequest(id, {
      status: 'Assigned',
      assignedWorker: { workerId: worker._id, name: worker.name, phone: worker.phone }
    });
    fetchData();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
          Waste Collection Dispatch
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Manage citizen doorstep requests for bulk waste, electronics, hazardous substances, and recyclable segregation.
        </p>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Waste Type & Weight</th>
              <th>Requester & Contact</th>
              <th>Pickup Address & Ward</th>
              <th>Preferred Date & Slot</th>
              <th>Assigned Officer</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>Loading requests...</td></tr>
            ) : requests.length === 0 ? (
              <tr><td colSpan="7" style={{ textAlign: 'center', padding: '24px' }}>No waste collection requests found.</td></tr>
            ) : (
              requests.map((r) => (
                <tr key={r._id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{r.wasteType}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.estimatedWeight}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 500 }}>{r.requester?.name}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.requester?.phone}</div>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px' }}>{r.ward}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {r.pickupAddress}
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px' }}>{new Date(r.preferredDate).toLocaleDateString()}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.preferredTimeSlot}</div>
                  </td>
                  <td>
                    {r.assignedWorker?.name ? (
                      <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--primary)' }}>
                        {r.assignedWorker.name}
                      </span>
                    ) : canAssign ? (
                      <select
                        className="form-control"
                        style={{ padding: '3px 6px', fontSize: '11px', width: 'auto' }}
                        onChange={(e) => handleAssignWorker(r._id, e.target.value)}
                        defaultValue=""
                      >
                        <option value="" disabled>Assign Officer...</option>
                        {suggestedWorkers(r).map(w => (
                          <option key={w._id} value={w._id}>{w.name} · {w.assignedZone || 'Unassigned'} · {w.workerStatus}</option>
                        ))}
                      </select>
                    ) : <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Not assigned</span>}
                  </td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                  <td>
                    <button className="btn btn-sm btn-subtle" onClick={() => setSelectedRequest(r)} style={{ fontSize: '11px', padding: '3px 8px' }}><Eye size={13} /> Details</button>
                    {!canAssign && ['Assigned', 'Scheduled'].includes(r.status) && (
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => handleStatusUpdate(r._id, 'Collected')}
                        style={{ fontSize: '11px', padding: '3px 8px' }}
                      >
                        {r.status === 'Assigned' ? 'Confirm pickup' : 'Mark collected'}
                      </button>
                    )}
                    {canAssign && r.status !== 'Collected' && r.status !== 'Cancelled' && (
                      <button
                        className="btn btn-sm btn-subtle"
                        style={{ color: '#DC2626', fontSize: '11px', padding: '3px 8px' }}
                        onClick={() => handleStatusUpdate(r._id, 'Cancelled')}
                      >
                        Cancel
                      </button>
                    )}
                    {canAssign && r.status !== 'Collected' && r.status !== 'Cancelled' && <span className="dispatch-awaiting">Awaiting field confirmation</span>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {selectedRequest && <div className="modal-backdrop" onClick={() => setSelectedRequest(null)}>
        <div className="modal-content waste-detail-modal" onClick={(event) => event.stopPropagation()}>
          <div className="modal-header"><div><span className="eyebrow">WASTE DISPATCH RECORD</span><h3 className="modal-title">{selectedRequest.wasteType}</h3></div><button className="btn btn-sm btn-subtle" onClick={() => setSelectedRequest(null)}><X size={18} /></button></div>
          <div className="modal-body waste-detail-body">
            <div className="waste-detail-status"><StatusBadge status={selectedRequest.status} /><span>Request #{selectedRequest._id?.slice(-6)}</span><span><Calendar size={13} /> {new Date(selectedRequest.preferredDate).toLocaleDateString('en-IN')} · {selectedRequest.preferredTimeSlot}</span></div>
            <div className="waste-detail-grid"><div><span>Requester</span><strong>{selectedRequest.requester?.name || 'Citizen'}</strong><small><Phone size={12} /> {selectedRequest.requester?.phone || 'No phone provided'}</small></div><div><span>Weight / volume</span><strong>{selectedRequest.estimatedWeight}</strong><small>{selectedRequest.ward || 'Location not tagged'}</small></div><div><span>Assigned worker</span><strong>{selectedRequest.assignedWorker?.name || 'Not assigned'}</strong><small>{selectedRequest.assignedWorker?.phone || 'Dispatch pending'}</small></div></div>
            <div className="waste-detail-address"><MapPin size={16} /><div><strong>Pickup address</strong><p>{selectedRequest.pickupAddress}</p>{selectedRequest.specialInstructions && <small>Access: {selectedRequest.specialInstructions}</small>}</div></div>
            <div className="waste-distance-line"><Navigation size={14} /> {distanceKm(selectedRequest) ? `${distanceKm(selectedRequest)} km from current browser location` : 'Allow location access to calculate distance from current location'} · Coordinates: {selectedRequest.location?.lat?.toFixed?.(5) || '—'}, {selectedRequest.location?.lng?.toFixed?.(5) || '—'}</div>
            {selectedRequest.location?.lat && <ReportLocationMap report={{ title: selectedRequest.pickupAddress, location: selectedRequest.location }} height="300px" />}
            {canAssign && selectedRequest.status !== 'Collected' && <div className="waste-detail-dispatch"><strong>Recommended workers for this location</strong><p>Workers matching {selectedRequest.ward || 'this district'} appear first.</p><div>{suggestedWorkers(selectedRequest).slice(0, 3).map((worker) => <span key={worker._id}>{worker.name} · {worker.assignedZone || 'Unassigned'} · {worker.workerStatus}</span>)}</div></div>}
          </div>
          <div className="modal-footer"><button className="btn btn-secondary" onClick={() => setSelectedRequest(null)}>Close</button>{!canAssign && ['Assigned', 'Scheduled'].includes(selectedRequest.status) && <button className="btn btn-primary" onClick={() => { handleStatusUpdate(selectedRequest._id, 'Collected'); setSelectedRequest(null); }}><CheckCircle size={14} /> Confirm collection</button>}</div>
        </div>
      </div>}
    </div>
  );
}
