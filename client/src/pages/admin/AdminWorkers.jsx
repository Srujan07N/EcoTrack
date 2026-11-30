import React, { useState, useEffect } from 'react';
import { Users, Phone, MapPin, Plus, X } from 'lucide-react';
import { api } from '../../services/api';
import WardSelect, { WardOptions } from '../../components/common/WardSelect';

export default function AdminWorkers({ refreshVersion = 0 }) {
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', assignedZone: '' });
  const [saving, setSaving] = useState(false);

  const fetchWorkers = () => {
    setLoading(true);
    api.getWorkers()
      .then(setWorkers)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchWorkers();
  }, [refreshVersion]);

  const handleToggleDuty = async (worker) => {
    const nextStatus = worker.workerStatus === 'On Duty' ? 'Available' : 'On Duty';
    await api.updateWorkerStatus(worker._id, { workerStatus: nextStatus });
    fetchWorkers();
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.createWorker(form);
      setForm({ name: '', email: '', password: '', phone: '', assignedZone: '' });
      setShowCreate(false);
      fetchWorkers();
    } catch (error) {
      alert(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
        <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
          Field Worker Operations & Roster
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Admin creates worker accounts, assigns zones, and controls duty status. Workers cannot self-register.
        </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowCreate(!showCreate)}>
          {showCreate ? <X size={14} /> : <Plus size={14} />} {showCreate ? 'Close' : 'Add Worker'}
        </button>
      </div>

      {showCreate && (
        <form className="card" onSubmit={handleCreate} style={{ padding: '16px', display: 'grid', gap: '10px' }}>
          <h3 style={{ fontSize: '15px', margin: 0 }}>Create field worker account</h3>
          <div className="grid-2">
            <input className="form-control" required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="form-control" required type="email" placeholder="Work email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input className="form-control" required minLength="6" type="password" placeholder="Temporary password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <input className="form-control" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <WardSelect value={form.assignedZone} onChange={(assignedZone) => setForm({ ...form, assignedZone })} />
            <WardOptions />
          </div>
          <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? 'Creating...' : 'Create Worker Account'}</button>
        </form>
      )}

      <div className="grid-3">
        {workers.map((worker) => (
          <div key={worker._id} className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{
                  width: '42px',
                  height: '42px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--primary)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '15px',
                  fontWeight: 600
                }}>
                  {worker.name[0]}
                </div>
                <div>
                  <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)' }}>
                    {worker.name}
                  </h3>
                  <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    {worker.email}
                  </div>
                </div>
              </div>

              <span style={{
                fontSize: '11px',
                fontWeight: 600,
                padding: '3px 8px',
                borderRadius: '4px',
                backgroundColor: worker.workerStatus === 'On Duty' ? 'rgba(37, 99, 235, 0.12)' : 'rgba(22, 163, 74, 0.12)',
                color: worker.workerStatus === 'On Duty' ? '#2563EB' : '#16A34A'
              }}>
                {worker.workerStatus || 'Available'}
              </span>
            </div>

            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <MapPin size={13} color="var(--primary)" />
                <span>Location: <strong>{worker.assignedZone || 'Unassigned'}</strong></span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={13} color="var(--primary)" />
                <span>Contact: {worker.phone || '+91 98450 11223'}</span>
              </div>
            </div>

            {worker.skills && worker.skills.length > 0 && (
              <div>
                <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                  Remediation Skills:
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px', marginTop: '4px' }}>
                  {worker.skills.map((skill, i) => (
                    <span key={i} style={{ fontSize: '10px', backgroundColor: 'var(--bg-subtle)', padding: '2px 6px', borderRadius: '4px', color: 'var(--text-secondary)' }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingTop: '12px',
              borderTop: '1px solid var(--border-color)',
              fontSize: '12px'
            }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Active Tasks: </span>
                <strong>{worker.activeTasks || 0}</strong>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Resolved: </span>
                <strong style={{ color: '#16A34A' }}>{worker.completedTasks || 0}</strong>
              </div>
            </div>

            <button
              className="btn btn-sm btn-secondary"
              onClick={() => handleToggleDuty(worker)}
              style={{ width: '100%', marginTop: '4px' }}
            >
              Toggle {worker.workerStatus === 'On Duty' ? 'To Available' : 'To On Duty'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
