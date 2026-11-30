import React, { useState, useEffect } from 'react';
import { Calendar, MapPin, Users, Plus, Award } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import OSMLocationPicker from '../../components/map/OSMLocationPicker';
import ReportLocationMap from '../../components/map/ReportLocationMap';

export default function AdminEvents({ refreshVersion = 0 }) {
  const { currentUser } = useAuth();
  const canManage = currentUser?.role === 'admin';
  const [events, setEvents] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [registrationEvent, setRegistrationEvent] = useState(null);
  const [enrollmentConsent, setEnrollmentConsent] = useState(false);

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Community Cleanup');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('07:00 AM - 11:00 AM');
  const [locationName, setLocationName] = useState('');
  const [locationCoords, setLocationCoords] = useState({ lat: 12.9716, lng: 77.5946 });
  const [locationSuggestions, setLocationSuggestions] = useState([]);
  const [pointsReward, setPointsReward] = useState(150);
  const minimumEventDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  const fetchEvents = () => {
    api.getEvents().then(setEvents).catch(console.error);
  };

  useEffect(() => {
    fetchEvents();
  }, [refreshVersion]);

  useEffect(() => {
    const query = locationName.trim();
    if (!canManage || query.length < 3) { setLocationSuggestions([]); return undefined; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const search = encodeURIComponent(`${query}, Karnataka`);
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=en&countrycodes=in&limit=5&q=${search}`, { signal: controller.signal, headers: { 'Accept-Language': 'en' } });
        setLocationSuggestions(await response.json());
      } catch (error) {
        if (error.name !== 'AbortError') setLocationSuggestions([]);
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [locationName, canManage]);

  const selectLocationSuggestion = (result) => {
    setLocationName(result.display_name || locationName);
    setLocationCoords({ lat: Number(result.lat), lng: Number(result.lon) });
    setLocationSuggestions([]);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.createEvent({
      title,
      description,
      category,
      date: new Date(date || Date.now() + 86400000 * 3),
      time,
      locationName,
      coordinates: locationCoords,
      pointsReward: Number(pointsReward)
    });
    setShowCreateModal(false);
    fetchEvents();
  };

  const handleJoin = async (eventId) => {
    try {
      await api.joinEvent(eventId);
      setRegistrationEvent(null);
      setEnrollmentConsent(false);
      fetchEvents();
    } catch (error) {
      alert(error.message);
    }
  };

  const markAttendance = async (event, participant, attendanceStatus) => {
    try {
      const updated = await api.updateEventAttendance(event._id, participant._id, attendanceStatus);
      setSelectedEvent(updated);
      fetchEvents();
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Environmental Events & Campaigns
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Organize community tree plantation drives, wetland restorations, and citizen cleanathon events.
          </p>
        </div>

        {canManage && <button className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus size={14} /> Schedule New Event
        </button>}
      </div>

      <div className="grid-3">
        {events.map((evt) => (
          <div key={evt._id} className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            {evt.bannerImage && (
              <img
                src={evt.bannerImage}
                alt={evt.title}
                style={{ width: '100%', height: '140px', objectFit: 'cover' }}
              />
            )}
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)', backgroundColor: 'var(--primary-light)', padding: '2px 6px', borderRadius: '4px' }}>
                  {evt.category}
                </span>
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#D97706' }}>
                  +{evt.pointsReward} Eco-Points
                </span>
              </div>

              <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', lineHeight: 1.3 }}>
                {evt.title}
              </h3>

              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', lineHeight: 1.4, flex: 1 }}>
                {evt.description}
              </p>

              <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', flexDirection: 'column', gap: '4px', paddingTop: '8px', borderTop: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Calendar size={12} /> {new Date(evt.date).toLocaleDateString()} • {evt.time}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={12} /> {evt.locationName}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-main)', fontWeight: 500 }}>
                  <Users size={12} /> {(evt.registeredCount ?? evt.participants?.length ?? 0)} Citizens Registered
                </div>
                {canManage ? <button className="btn btn-sm btn-secondary" onClick={() => setSelectedEvent(evt)}>View registrations</button> : (() => {
                  const currentUserId = (currentUser?._id || currentUser?.id)?.toString();
                  const registration = evt.participants?.find((participant) => {
                    const participantUserId = (participant.userId?._id || participant.userId)?.toString();
                    return participantUserId && participantUserId === currentUserId;
                  });
                  return registration ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', padding: '8px', background: 'var(--bg-subtle)', borderRadius: '6px' }}>
                      <strong>Registration: {registration.attendanceStatus || 'Registered'}</strong>
                      <span>Check-in code: <strong>{registration.registrationCode || 'Not available for older registration'}</strong></span>
                      {registration.attendanceStatus === 'Attended' ? <span>Attendance verified. Your event points are now available.</span> : registration.attendanceStatus === 'No-show' ? <span>Attendance was not verified. Contact the campaign administrator if this is incorrect.</span> : <span>Bring this code and a valid ID to the venue. Points unlock after verified attendance.</span>}
                    </div>
                  ) : <button className="btn btn-sm btn-primary" onClick={() => { setRegistrationEvent(evt); setEnrollmentConsent(false); }}>Review & register</button>;
                })()}
              </div>
              {evt.coordinates?.lat && <ReportLocationMap report={{ title: evt.title, location: evt.coordinates }} height="170px" />}
            </div>
          </div>
        ))}
      </div>

      {!canManage && registrationEvent && (
        <div className="modal-backdrop" onClick={() => setRegistrationEvent(null)}>
          <div className="modal-content" style={{ maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header"><div><h3 className="modal-title">Confirm campaign enrollment</h3><p className="field-help">{registrationEvent.title}</p></div><button className="btn btn-sm btn-subtle" onClick={() => setRegistrationEvent(null)}>✕</button></div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ padding: '14px', background: 'var(--bg-subtle)', borderRadius: '8px', fontSize: '13px', lineHeight: 1.6 }}><strong>Before you enroll</strong><br />Your name, phone, email, and location are shared with the campaign administrator for attendance verification. Bring your registration code and valid ID to the venue. Eco-points are credited only after verified attendance.</div>
              <label style={{ display: 'flex', gap: '9px', alignItems: 'flex-start', fontSize: '13px' }}><input type="checkbox" checked={enrollmentConsent} onChange={(e) => setEnrollmentConsent(e.target.checked)} /> <span>I agree to enroll and share my registration details for this campaign.</span></label>
              <div className="modal-footer" style={{ padding: '12px 0 0', background: 'transparent' }}><button className="btn btn-secondary" onClick={() => setRegistrationEvent(null)}>Cancel</button><button className="btn btn-primary" disabled={!enrollmentConsent} onClick={() => handleJoin(registrationEvent._id)}>Confirm enrollment</button></div>
            </div>
          </div>
        </div>
      )}

      {canManage && selectedEvent && (
        <div className="modal-backdrop" onClick={() => setSelectedEvent(null)}>
          <div className="modal-content" style={{ maxWidth: '760px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div><h3 className="modal-title">{selectedEvent.title} registrations</h3><p className="field-help">Verify registration code and citizen identity before marking attendance.</p></div>
              <button className="btn btn-sm btn-subtle" onClick={() => setSelectedEvent(null)}>✕</button>
            </div>
            <div className="modal-body">
              {selectedEvent.participants?.length ? <div className="table-container"><table className="data-table"><thead><tr><th>Citizen identity</th><th>Registration</th><th>Status / note</th><th>Action</th></tr></thead><tbody>
                {selectedEvent.participants.map((participant) => <tr key={participant._id}><td><strong>{participant.name}</strong><br /><small>{participant.userId?.email || 'Email unavailable'}<br />{participant.userId?.phone || 'Phone unavailable'} · {participant.userId?.ward || 'Location not set'}</small></td><td><strong>Code {participant.registrationCode || 'N/A'}</strong><br /><small>{new Date(participant.registeredAt).toLocaleString('en-IN')}</small></td><td>{participant.attendanceStatus || 'Registered'}{participant.pointsAwarded ? ' · points awarded' : ''}</td><td>{(participant.attendanceStatus || 'Registered') === 'Registered' ? <div style={{ display: 'flex', gap: '6px' }}><button className="btn btn-sm btn-primary" onClick={() => markAttendance(selectedEvent, participant, 'Attended')}>Mark attended</button><button className="btn btn-sm btn-secondary" onClick={() => markAttendance(selectedEvent, participant, 'No-show')}>No-show</button></div> : <span>Action completed</span>}</td></tr>)}
              </tbody></table></div> : <div className="citizen-empty">No citizens registered yet.</div>}
              <div style={{ marginTop: '14px', padding: '12px', background: 'var(--bg-subtle)', borderRadius: '8px', fontSize: '12px' }}>Reward rule: <strong>{selectedEvent.pointsReward} Eco-Points</strong> are added once when attendance is marked. Registration alone earns no points.</div>
            </div>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {canManage && showCreateModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '540px' }}>
            <div className="modal-header">
              <h3 className="modal-title">Schedule Environmental Campaign</h3>
              <button className="btn btn-sm btn-subtle" onClick={() => setShowCreateModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate} className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label">Event Title *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Bellandur Lake Shoreline Restoration"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select
                    className="form-control"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="Community Cleanup">Community Cleanup</option>
                    <option value="Tree Plantation">Tree Plantation</option>
                    <option value="E-Waste Drive">E-Waste Drive</option>
                    <option value="Riverbank Restoration">Riverbank Restoration</option>
                    <option value="Awareness Workshop">Awareness Workshop</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Eco-Points Reward</label>
                  <input
                    type="number"
                    className="form-control"
                    value={pointsReward}
                    onChange={(e) => setPointsReward(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input
                    type="date"
                    className="form-control"
                    min={minimumEventDate}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Time Window</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="07:00 AM - 10:30 AM"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Location Venue</label>
                <div className="event-location-search"><input type="text" className="form-control" placeholder="Search park, lake, street or venue" value={locationName} onChange={(e) => setLocationName(e.target.value)} required />{locationSuggestions.length > 0 && <div className="event-location-suggestions">{locationSuggestions.map((result) => <button type="button" key={result.place_id} onClick={() => selectLocationSuggestion(result)}>{result.display_name}</button>)}</div>}</div>
                <span className="field-help">Search a venue or place the exact event point on the map.</span>
              </div>

              <div className="form-group event-map-group">
                <div className="waste-map-label"><label className="form-label">Confirm venue point *</label><span>{locationCoords.lat.toFixed(5)}, {locationCoords.lng.toFixed(5)}</span></div>
                <OSMLocationPicker key={`${locationCoords.lat}-${locationCoords.lng}`} initialLat={locationCoords.lat} initialLng={locationCoords.lng} onLocationChange={({ lat, lng, address }) => { setLocationCoords({ lat, lng }); if (address && !locationName.trim()) setLocationName(address); }} />
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  className="form-control"
                  rows="2"
                  placeholder="Goals, what participants should bring, tools provided..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                />
              </div>

              <div className="modal-footer" style={{ padding: '12px 0 0 0', background: 'transparent' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Publish Campaign</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
