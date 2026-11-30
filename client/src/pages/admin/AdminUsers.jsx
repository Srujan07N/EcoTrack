import React, { useState, useEffect } from 'react';
import { Users, Award, Shield, UserCheck, Star } from 'lucide-react';
import { api } from '../../services/api';

export default function AdminUsers({ refreshVersion = 0 }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getUsers()
      .then(setUsers)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [refreshVersion]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
          User & Citizen Management
        </h1>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Role-based access management, Eco-Points balances, and citizen environmental engagement status.
        </p>
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Ward / Zone</th>
              <th>Eco-Points</th>
              <th>Recognition Badge</th>
              <th>Joined Date</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan="6" style={{ textAlign: 'center', padding: '24px' }}>Loading users...</td></tr>
            ) : (
              users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '32px',
                        height: '32px',
                        borderRadius: '50%',
                        backgroundColor: u.role === 'admin' ? 'var(--primary)' : (u.role === 'worker' ? '#2563EB' : '#D97706'),
                        color: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '12px',
                        fontWeight: 600
                      }}>
                        {u.name[0]}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)' }}>{u.name}</div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      textTransform: 'capitalize',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      backgroundColor: u.role === 'admin' ? 'rgba(23,107,77,0.1)' : (u.role === 'worker' ? 'rgba(37,99,235,0.1)' : 'rgba(217,119,6,0.1)'),
                      color: u.role === 'admin' ? 'var(--primary)' : (u.role === 'worker' ? '#2563EB' : '#D97706')
                    }}>
                      {u.role}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {u.role === 'worker' ? u.assignedZone : u.ward}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--primary)' }}>
                      {u.ecoPoints || 0} pts
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-main)', display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <Star size={12} color="#D97706" /> {u.badge || 'Green Novice'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                      {new Date(u.createdAt).toLocaleDateString()}
                    </span>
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
