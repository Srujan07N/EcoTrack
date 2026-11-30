import React, { useEffect, useState } from 'react';
import {
  Upload,
  Camera,
  MapPin,
  AlertTriangle,
  Check,
  Award,
  Sparkles,
  Info
} from 'lucide-react';
import OSMMapPicker from '../map/OSMMapPicker';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import WardSelect, { WardOptions } from '../common/WardSelect';

const HAZARD_OPTIONS = [
  'Near Water Body / Drinking Source',
  'Flammable / Fire Risk',
  'Blocking Road or Pedestrian Path',
  'Adjacent to School or Hospital',
  'Toxic Odors or Fumes'
];

export default function ReportForm({ onSuccess, onCancel }) {
  const { currentUser, refreshUserData } = useAuth();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Illegal Waste Dumping');
  const [severity, setSeverity] = useState('Medium');
  const [estimatedVolume, setEstimatedVolume] = useState('');
  const [selectedHazards, setSelectedHazards] = useState([]);
  const [description, setDescription] = useState('');

  // Location fields
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [ward, setWard] = useState(currentUser?.ward || '');
  const [pincode, setPincode] = useState('');
  const [coords, setCoords] = useState({ lat: 12.9716, lng: 77.5946 });
  const [geoGeometry, setGeoGeometry] = useState({ type: 'Point', coordinates: [12.9716, 77.5946] });
  const [locationSearching, setLocationSearching] = useState(false);
  const [locationSuggestions, setLocationSuggestions] = useState([]);

  // Photo
  const [imagePreview, setImagePreview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Toggle Hazard Pill
  const toggleHazard = (hazard) => {
    if (selectedHazards.includes(hazard)) {
      setSelectedHazards(selectedHazards.filter(h => h !== hazard));
    } else {
      setSelectedHazards([...selectedHazards, hazard]);
    }
  };

  // Image Upload handler with validation
  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Invalid file format. Please upload an image file (JPEG, PNG, WebP).');
        e.target.value = '';
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        alert('File size exceeds the 10MB maximum limit. Please select a smaller photo.');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result);
      };
      reader.onerror = () => {
        alert('Failed to read image file. Please try again.');
      };
      reader.readAsDataURL(file);
    }
  };

  // Preset demo photo helper
  const handleUseDemoPhoto = (url) => {
    setImagePreview(url);
  };

  // Map change callback
  const handleMapLocationChange = ({ lat, lng, geoGeometry, address: resolvedAddress, pincode: resolvedPincode, landmark: resolvedLandmark }) => {
    setCoords({ lat, lng });
    setGeoGeometry(geoGeometry);
    if (resolvedAddress) setAddress(resolvedAddress);
    if (resolvedPincode) setPincode(resolvedPincode);
    if (resolvedLandmark) setLandmark(resolvedLandmark);
  };

  useEffect(() => {
    const query = address.trim();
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
  }, [address, ward]);

  const selectLocationSuggestion = (result) => {
    const next = { lat: Number(result.lat), lng: Number(result.lon) };
    setAddress(result.display_name || address);
    setPincode(result.address?.postcode || '');
    setLandmark(result.address?.road || result.address?.suburb || '');
    setCoords(next);
    setGeoGeometry({ type: 'Point', coordinates: [next.lat, next.lng] });
    setLocationSuggestions([]);
  };

  const searchLocation = async () => {
    if (!address.trim()) return;
    setLocationSearching(true);
    try {
      const query = encodeURIComponent(`${address}, ${ward}, Karnataka`);
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=en&countrycodes=in&limit=1&q=${query}`, { headers: { 'Accept-Language': 'en' } });
      const results = await response.json();
      if (!results[0]) return alert('Location not found. Add a nearby landmark or choose the point on map.');
      const next = { lat: Number(results[0].lat), lng: Number(results[0].lon) };
      setAddress(results[0].display_name || address);
      setPincode(results[0].address?.postcode || '');
      setLandmark(results[0].address?.road || results[0].address?.suburb || '');
      setCoords(next);
      setGeoGeometry({ type: 'Point', coordinates: [next.lat, next.lng] });
    } finally {
      setLocationSearching(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title || !description || !address) {
      alert('Please fill in required fields (Title, Description, and Address).');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        title,
        description,
        category,
        severity,
        estimatedVolume,
        hazardFlags: selectedHazards,
        location: {
          address,
          landmark,
          ward,
          pincode,
          lat: coords.lat,
          lng: coords.lng
        },
        geoGeometry: geoGeometry || { type: 'Point', coordinates: [coords.lat, coords.lng] },
        images: imagePreview ? [imagePreview] : [],
        reportedBy: {
          userId: currentUser?._id,
          name: currentUser?.name || 'Citizen Reporter',
          email: currentUser?.email || '',
          phone: currentUser?.phone || ''
        }
      };

      await api.createReport(payload);
      setSuccessMessage(currentUser?.role === 'citizen'
        ? 'Environmental report submitted. +50 Eco-Points added to your balance.'
        : 'Environmental report logged for administrative triage.');
      await refreshUserData();

      setTimeout(() => {
        onSuccess?.();
      }, 1500);
    } catch (err) {
      alert(err.message || 'Failed to submit report');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="card" style={{ maxWidth: '880px', margin: '0 auto', overflow: 'hidden' }}>
      <div className="card-header" style={{ backgroundColor: 'var(--bg-subtle)' }}>
        <div>
          <h2 style={{ fontSize: '18px', fontWeight: 700, color: 'var(--text-main)' }}>
            Report an Environmental Issue
          </h2>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Submit verified location, area boundary, and hazard observations to dispatch municipal field response.
          </p>
        </div>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          backgroundColor: 'rgba(23, 107, 77, 0.12)',
          color: 'var(--primary)',
          padding: '4px 10px',
          borderRadius: '20px',
          fontSize: '12px',
          fontWeight: 600
        }}>
          <Sparkles size={14} /> {currentUser?.role === 'citizen' ? 'Earn +50 Eco-Points' : 'Log complaint for triage'}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        {successMessage && (
          <div style={{
            padding: '12px 16px',
            backgroundColor: '#ECFDF5',
            color: '#047857',
            border: '1px solid #A7F3D0',
            borderRadius: 'var(--radius-sm)',
            fontSize: '13px',
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <Check size={16} /> {successMessage}
          </div>
        )}

        {/* 1. Incident Essentials */}
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Report Title *</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Commercial Waste Dumping near Wetland Boundary"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Environmental Category *</label>
            <select
              className="form-control"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
            >
              <option value="Illegal Waste Dumping">Illegal Waste Dumping</option>
              <option value="Industrial Effluents / Water Pollution">Industrial Effluents / Water Pollution</option>
              <option value="Plastic Litter Hotspot">Plastic Litter Hotspot</option>
              <option value="Open Burning / Air Pollution">Open Burning / Air Pollution</option>
              <option value="Unauthorized Tree Cutting">Unauthorized Tree Cutting</option>
              <option value="Hazardous Chemical Spill">Hazardous Chemical Spill</option>
              <option value="Sewage Overflow">Sewage Overflow</option>
            </select>
          </div>
        </div>

        {/* 2. Severity & Estimated Volume */}
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Severity Level</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
              {['Low', 'Medium', 'High', 'Critical'].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSeverity(lvl)}
                  style={{
                    padding: '8px 4px',
                    fontSize: '12px',
                    fontWeight: 600,
                    borderRadius: '4px',
                    border: '1px solid',
                    cursor: 'pointer',
                    textAlign: 'center',
                    backgroundColor: severity === lvl
                      ? (lvl === 'Critical' ? '#DC2626' : (lvl === 'High' ? '#EA580C' : 'var(--primary)'))
                      : 'var(--bg-surface)',
                    color: severity === lvl ? '#FFFFFF' : 'var(--text-secondary)',
                    borderColor: severity === lvl
                      ? (lvl === 'Critical' ? '#DC2626' : (lvl === 'High' ? '#EA580C' : 'var(--primary)'))
                      : 'var(--border-color)'
                  }}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Estimated Waste Volume / Impact Size</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Approx 50 sq meters, 3 truckloads, or 25 bags"
              value={estimatedVolume}
              onChange={(e) => setEstimatedVolume(e.target.value)}
            />
          </div>
        </div>

        {/* 3. Immediate Hazard Flags */}
        <div className="form-group">
          <label className="form-label">Immediate Environmental Hazards (Select all that apply)</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
            {HAZARD_OPTIONS.map((hazard) => {
              const isSelected = selectedHazards.includes(hazard);
              return (
                <button
                  key={hazard}
                  type="button"
                  onClick={() => toggleHazard(hazard)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 500,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    border: '1px solid',
                    backgroundColor: isSelected ? 'rgba(220, 38, 38, 0.1)' : 'var(--bg-surface)',
                    color: isSelected ? '#DC2626' : 'var(--text-secondary)',
                    borderColor: isSelected ? 'rgba(220, 38, 38, 0.4)' : 'var(--border-color)'
                  }}
                >
                  {isSelected ? <Check size={12} /> : <AlertTriangle size={12} />}
                  {hazard}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Detailed Description */}
        <div className="form-group">
          <label className="form-label">Detailed Description & Observations *</label>
          <textarea
            className="form-control"
            rows="3"
            placeholder="Describe the nature of the pollutant, smoke color, odor, source of discharge, and any repeated violations..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
          />
        </div>

        {/* 5. Address Details */}
        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Street / Exact Location Address *</label>
            <div style={{ position: 'relative' }}>
              <div style={{ display: 'flex', gap: '6px' }}>
              <input
                type="text"
                className="form-control"
                placeholder="Street, landmark, area"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                required
              />
              <button type="button" className="btn btn-secondary" onClick={searchLocation} disabled={locationSearching}>
                {locationSearching ? 'Searching…' : 'Find'}
              </button>
              </div>
              {locationSuggestions.length > 0 && (
                <div style={{ position: 'absolute', zIndex: 20, top: '100%', left: 0, right: '56px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)', boxShadow: 'var(--shadow-md)' }}>
                  {locationSuggestions.map((result) => (
                    <button key={result.place_id} type="button" onClick={() => selectLocationSuggestion(result)} style={{ display: 'block', width: '100%', border: 0, borderBottom: '1px solid var(--border-color)', background: 'transparent', padding: '8px 10px', textAlign: 'left', fontSize: '12px', color: 'var(--text-main)', cursor: 'pointer' }}>
                      {result.display_name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Prominent Landmark</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. Opposite Gate 4 Tech Park, behind water pump house"
              value={landmark}
              onChange={(e) => setLandmark(e.target.value)}
            />
          </div>
        </div>

        <div className="grid-2">
          <div className="form-group">
            <label className="form-label">Karnataka location (district / taluk / zone / ward)</label>
            <WardSelect value={ward} onChange={setWard} required />
            <WardOptions />
          </div>

          <div className="form-group">
            <label className="form-label">Pincode</label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. 560103"
              value={pincode}
              onChange={(e) => setPincode(e.target.value)}
            />
          </div>
        </div>

        {/* 6. Interactive OpenStreetMap Picker with Point / Polygon / Line Drawing */}
        <div className="form-group">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '6px' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>
              Interactive OpenStreetMap Demarcation (Pin, Area Polygon, or Stretch Line) *
            </label>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Lat: {coords.lat.toFixed(5)}, Lng: {coords.lng.toFixed(5)} ({geoGeometry?.type || 'Point'})
            </span>
          </div>

          <OSMMapPicker
            key={`${coords.lat}-${coords.lng}`}
            initialLat={coords.lat}
            initialLng={coords.lng}
            initialGeometry={geoGeometry}
            onLocationChange={handleMapLocationChange}
            height="340px"
          />
        </div>

        {/* 7. Image Upload & Demo Presets */}
        <div className="form-group">
          <label className="form-label">Upload Photographic Evidence</label>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input
              type="file"
              accept="image/*"
              className="form-control"
              onChange={handleImageChange}
            />

            {/* Quick Demo Photo Presets */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11px', color: 'var(--text-secondary)' }}>
              <span>Or pick realistic test photo:</span>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                style={{ fontSize: '11px', padding: '3px 8px' }}
                onClick={() => handleUseDemoPhoto('https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=800&q=80')}
              >
                Dump Site
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                style={{ fontSize: '11px', padding: '3px 8px' }}
                onClick={() => handleUseDemoPhoto('https://images.unsplash.com/photo-1621451537084-482c73073a0f?auto=format&fit=crop&w=800&q=80')}
              >
                Canal Pollution
              </button>
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                style={{ fontSize: '11px', padding: '3px 8px' }}
                onClick={() => handleUseDemoPhoto('https://images.unsplash.com/photo-1530587191325-3db32d826c18?auto=format&fit=crop&w=800&q=80')}
              >
                Plastic Heap
              </button>
            </div>

            {imagePreview && (
              <div style={{ position: 'relative', width: 'fit-content', marginTop: '6px' }}>
                <img
                  src={imagePreview}
                  alt="Evidence Preview"
                  style={{ height: '120px', borderRadius: 'var(--radius-sm)', objectFit: 'cover', border: '1px solid var(--border-color)' }}
                />
                <button
                  type="button"
                  onClick={() => setImagePreview('')}
                  style={{
                    position: 'absolute',
                    top: '4px',
                    right: '4px',
                    backgroundColor: 'rgba(0,0,0,0.6)',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '50%',
                    width: '20px',
                    height: '20px',
                    cursor: 'pointer',
                    fontSize: '11px'
                  }}
                >
                  ✕
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '12px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
          {onCancel && (
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={isSubmitting}>
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={isSubmitting}
            style={{ fontWeight: 600, padding: '10px 24px' }}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Environmental Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
