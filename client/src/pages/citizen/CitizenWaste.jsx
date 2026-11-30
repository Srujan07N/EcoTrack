import React, { useState, useEffect } from 'react';
import { Trash2, Plus, Calendar, Clock, CheckCircle2, Sparkles } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';
import WardSelect, { WardOptions } from '../../components/common/WardSelect';
import OSMLocationPicker from '../../components/map/OSMLocationPicker';

export default function CitizenWaste() {
  const { currentUser, refreshUserData } = useAuth();
  const [requests, setRequests] = useState([]);
  const [showModal, setShowModal] = useState(false);

  // Form state
  const [wasteType, setWasteType] = useState('Bulk Dry Waste');
  const [estimatedWeight, setEstimatedWeight] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupCoords, setPickupCoords] = useState({ lat: 12.9716, lng: 77.5946 });
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [ward, setWard] = useState(currentUser?.ward || '');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredTimeSlot, setPreferredTimeSlot] = useState('Morning (08:00 AM - 12:00 PM)');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const minimumPickupDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const fetchRequests = () => {
    if (!currentUser?._id) return;
    api.getWasteRequests({ userId: currentUser._id })
      .then(setRequests)
      .catch(console.error);
  };

  useEffect(() => {
    fetchRequests();
  }, [currentUser]);

  useEffect(() => {
    const query = pickupAddress.trim();
    if (query.length < 3) { setLocationSuggestions([]); return undefined; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const search = encodeURIComponent(`${query}, ${ward}, Karnataka`);
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=en&countrycodes=in&limit=5&q=${search}`, { signal: controller.signal, headers: { 'Accept-Language': 'en' } });
        setLocationSuggestions(await response.json());
      } catch (error) {
        if (error.name !== 'AbortError') setLocationSuggestions([]);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [pickupAddress, ward]);

  const selectPickupSuggestion = (result) => {
    const next = { lat: Number(result.lat), lng: Number(result.lon) };
    setPickupAddress(result.display_name || pickupAddress);
    setPickupCoords(next);
    setLocationSuggestions([]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!pickupAddress || !preferredDate) {
      alert('Please enter pickup address and preferred date');
      return;
    }

    try {
      setSubmitting(true);
      await api.createWasteRequest({
        requester: {
          userId: currentUser?._id,
          name: currentUser?.name || 'Citizen',
          email: currentUser?.email || '',
          phone: currentUser?.phone || '+91 99887 11223'
        },
        wasteType,
        estimatedWeight: estimatedWeight || '15-20 kg',
        pickupAddress,
        ward,
        preferredDate: new Date(preferredDate),
        preferredTimeSlot,
        specialInstructions,
        location: pickupCoords
      });
      await refreshUserData();
      setShowModal(false);
      fetchRequests();
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Doorstep Waste Collection Requests
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Schedule pickup for bulk dry waste, obsolete electronics, paints/chemicals, and large garden greenery.
          </p>
        </div>

        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={14} /> Request Waste Pickup
        </button>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Waste Category</th>
              <th>Estimated Weight</th>
              <th>Pickup Address</th>
              <th>Pickup Date & Slot</th>
              <th>Assigned Officer</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No collection requests scheduled. Click "Request Waste Pickup" to schedule doorstep waste removal!
                </td>
              </tr>
            ) : (
              requests.map((r) => (
                <tr key={r._id}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{r.wasteType}</div>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{r.estimatedWeight}</span>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px' }}>{r.pickupAddress}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{r.ward}</div>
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
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Scheduling...</span>
                    )}
                  </td>
                  <td>
                    <StatusBadge status={r.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '540px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Request Doorstep Waste Collection</h3>
              <button className="btn btn-sm btn-subtle" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit} className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Waste Type *</label>
                <select
                  className="form-control"
                  value={wasteType}
                  onChange={(e) => setWasteType(e.target.value)}
                >
                  <option value="Bulk Dry Waste">Bulk Dry Waste (Cardboard, furniture wood, packaging)</option>
                  <option value="E-Waste">E-Waste (Monitors, batteries, phones, printed circuits)</option>
                  <option value="Hazardous Chemicals/Paint">Hazardous Chemicals / Solvents / Paint Cans</option>
                  <option value="Recyclable Plastic">Recyclable Plastic (HDPE drums, stretch films)</option>
                  <option value="Organic / Garden Greenery">Organic Garden Greenery & Pruned Branches</option>
                </select>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Estimated Weight / Volume</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 20 kg or 3 sacks"
                    value={estimatedWeight}
                    onChange={(e) => setEstimatedWeight(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Karnataka location (district / taluk / zone / ward)</label>
                  <WardSelect value={ward} onChange={setWard} required />
                  <WardOptions />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Pickup Address *</label>
                <div className="waste-address-search">
                  <input type="text" className="form-control" placeholder="Search house, street, landmark or area" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} required />
                  {locationSuggestions.length > 0 && <div className="waste-location-suggestions">{locationSuggestions.map((result) => <button type="button" key={result.place_id} onClick={() => selectPickupSuggestion(result)}>{result.display_name}</button>)}</div>}
                </div>
                <span className="field-help">Search an address or tap the exact pickup point on the map below.</span>
              </div>

              <div className="form-group waste-map-group">
                <div className="waste-map-label"><label className="form-label">Confirm pickup point *</label><span>{pickupCoords.lat.toFixed(5)}, {pickupCoords.lng.toFixed(5)}</span></div>
                <OSMLocationPicker key={`${pickupCoords.lat}-${pickupCoords.lng}`} initialLat={pickupCoords.lat} initialLng={pickupCoords.lng} onLocationChange={({ lat, lng, address }) => { setPickupCoords({ lat, lng }); if (address) setPickupAddress(address); }} />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Preferred Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    min={minimumPickupDate}
                    value={preferredDate}
                    onChange={(e) => setPreferredDate(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Time Slot</label>
                  <select
                    className="form-control"
                    value={preferredTimeSlot}
                    onChange={(e) => setPreferredTimeSlot(e.target.value)}
                  >
                    <option value="Morning (08:00 AM - 12:00 PM)">Morning (08:00 AM - 12:00 PM)</option>
                    <option value="Afternoon (12:00 PM - 04:00 PM)">Afternoon (12:00 PM - 04:00 PM)</option>
                    <option value="Evening (04:00 PM - 07:00 PM)">Evening (04:00 PM - 07:00 PM)</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Special Access Instructions</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="e.g. Keep waste near gate, call 10 mins before arrival..."
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                />
              </div>

              <div className="modal-footer" style={{ padding: '12px 0 0 0', background: 'transparent' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Scheduling...' : 'Schedule Pickup (+30 Pts)'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
