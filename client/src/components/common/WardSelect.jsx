import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';

export default function WardSelect({ value, onChange, required = false, placeholder = 'Search Karnataka district, taluk, zone, or ward' }) {
  return (
    <input
      list="ecotrack-locations"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      className="form-control"
    />
  );
}

export function WardOptions() {
  const [wards, setWards] = useState([]);
  useEffect(() => { api.getLocations().then(setWards).catch(() => {}); }, []);
  return <datalist id="ecotrack-locations">{wards.map((location) => (
    <option key={`${location.type}-${location.city}-${location.name}`} value={location.name} label={`District · ${location.city}`} />
  ))}</datalist>;
}
