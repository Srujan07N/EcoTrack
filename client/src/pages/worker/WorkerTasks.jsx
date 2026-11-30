import React, { useState, useEffect } from 'react';
import { ClipboardList, CheckCircle2, Clock, MapPin, Eye } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function WorkerTasks({ onSelectTask, refreshVersion = 0 }) {
  const { currentUser } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [filterStatus, setFilterStatus] = useState('All');
  const [loading, setLoading] = useState(true);

  const fetchTasks = (silent = false) => {
    if (!currentUser?._id) return;
    if (!silent) setLoading(true);
    api.getReports({ workerId: currentUser._id, status: filterStatus })
      .then(setTasks)
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchTasks(refreshVersion > 0);
  }, [currentUser, filterStatus, refreshVersion]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            My Assigned Field Tasks
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            All environmental remediation orders assigned to Officer {currentUser?.name}.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {['All', 'Assigned', 'In Progress', 'Reopened', 'Resolved'].map(st => (
            <button
              key={st}
              className={`btn btn-sm ${filterStatus === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setFilterStatus(st)}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Task / Incident</th>
              <th>Category</th>
              <th>Severity</th>
              <th>Address & Ward</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>Loading tasks...</td></tr>
            ) : tasks.length === 0 ? (
              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>No tasks found for current filter.</td></tr>
            ) : (
              tasks.map(t => (
                <tr key={t._id} onClick={() => onSelectTask(t)} style={{ cursor: 'pointer' }}>
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{t.title}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Assigned on {new Date(t.createdAt).toLocaleDateString()}</div>
                  </td>
                  <td><span style={{ fontSize: '12px' }}>{t.category}</span></td>
                  <td>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      color: t.severity === 'Critical' ? '#DC2626' : 'var(--text-secondary)'
                    }}>
                      {t.severity}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px' }}>{t.location?.ward}</div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{t.location?.address}</div>
                  </td>
                  <td><StatusBadge status={t.status} /></td>
                  <td>
                    <button className="btn btn-sm btn-primary" onClick={(e) => { e.stopPropagation(); onSelectTask(t); }}>
                      <Eye size={13} /> Update
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
