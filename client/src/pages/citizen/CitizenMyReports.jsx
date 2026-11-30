import React, { useState, useEffect, useMemo } from 'react';
import { FileText, PlusCircle, Calendar, MapPin, Eye, CheckCircle2, Clock, AlertCircle, Filter } from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function CitizenMyReports({ onSelectReport, onNewReport, refreshVersion = 0 }) {
  const { currentUser } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('All');

  useEffect(() => {
    if (!currentUser?._id) return;
    api.getReports({ reportedBy: currentUser._id })
      .then(setReports)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentUser, refreshVersion]);

  const counts = useMemo(() => {
    return {
      all: reports.length,
      active: reports.filter((r) => !['Resolved', 'Rejected'].includes(r.status)).length,
      resolved: reports.filter((r) => r.status === 'Resolved').length,
      reopened: reports.filter((r) => r.status === 'Reopened').length
    };
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (filterStatus === 'All') return reports;
    if (filterStatus === 'Active') return reports.filter((r) => !['Resolved', 'Rejected'].includes(r.status));
    return reports.filter((r) => r.status.toLowerCase() === filterStatus.toLowerCase());
  }, [reports, filterStatus]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.02em', margin: 0 }}>
            My Environmental Reports & Remediation Tracker
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', margin: 0 }}>
            Inspect assigned municipal officers, real-time remediation progress, citizen feedback, and resolution proof.
          </p>
        </div>

        <button className="btn btn-primary" onClick={onNewReport} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <PlusCircle size={15} /> Log New Incident
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px' }}>
        <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A' }}>
            <FileText size={18} />
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-main)' }}>{counts.all}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Total Filed</div>
          </div>
        </div>

        <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(37, 99, 235, 0.12)', color: '#2563EB' }}>
            <Clock size={18} />
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#2563EB' }}>{counts.active}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>In Remediation</div>
          </div>
        </div>

        <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A' }}>
            <CheckCircle2 size={18} />
          </div>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#16A34A' }}>{counts.resolved}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Resolved & Closed</div>
          </div>
        </div>

        {counts.reopened > 0 && (
          <div className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: '12px', borderColor: 'rgba(217, 119, 6, 0.3)' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(217, 119, 6, 0.12)', color: '#D97706' }}>
              <AlertCircle size={18} />
            </div>
            <div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#D97706' }}>{counts.reopened}</div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Reopened</div>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginRight: '4px' }}>
          <Filter size={13} /> Filter:
        </span>
        {['All', 'Active', 'Pending Verification', 'Verified', 'In Progress', 'Resolved', 'Reopened', 'Rejected'].map((tab) => (
          <button
            key={tab}
            onClick={() => setFilterStatus(tab)}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 600,
              borderRadius: '20px',
              cursor: 'pointer',
              border: '1px solid',
              borderColor: filterStatus === tab ? 'var(--primary)' : 'var(--border-color)',
              backgroundColor: filterStatus === tab ? 'var(--primary)' : 'var(--bg-main)',
              color: filterStatus === tab ? '#FFFFFF' : 'var(--text-secondary)',
              transition: 'all 0.15s ease'
            }}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Reports Listing */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {loading ? (
          <div className="card" style={{ padding: '40px', textAlign: 'center', color: 'var(--text-muted)' }}>
            Loading your reports stream…
          </div>
        ) : filteredReports.length === 0 ? (
          <div className="card" style={{ padding: '44px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
            <FileText size={40} color="var(--text-muted)" style={{ opacity: 0.5 }} />
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
              {filterStatus === 'All' ? 'No reports filed yet' : `No reports found matching "${filterStatus}"`}
            </h3>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', maxWidth: '420px', margin: 0 }}>
              {filterStatus === 'All'
                ? 'Notice illegal dumping, sewage leakage, or hazardous burning in your area? Submit your first report to mobilize municipal teams and earn Eco-Points.'
                : 'Try switching to another status tab or view all reports.'}
            </p>
            {filterStatus === 'All' ? (
              <button className="btn btn-primary" onClick={onNewReport} style={{ marginTop: '8px' }}>
                <PlusCircle size={14} /> Report an Environmental Issue
              </button>
            ) : (
              <button className="btn btn-secondary btn-sm" onClick={() => setFilterStatus('All')} style={{ marginTop: '8px' }}>
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          filteredReports.map((report) => (
            <div
              key={report._id}
              className="card"
              onClick={() => onSelectReport(report)}
              style={{
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
                border: '1px solid var(--border-color)',
                borderRadius: '10px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)' }}>
                    REF #{report._id.substring(report._id.length - 6).toUpperCase()}
                  </span>
                  <StatusBadge status={report.status} />
                  <span
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 8px',
                      borderRadius: '6px',
                      backgroundColor: 'var(--bg-subtle)',
                      color: 'var(--text-secondary)'
                    }}
                  >
                    {report.category}
                  </span>
                </div>

                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  Filed on {new Date(report.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
              </div>

              <div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', margin: '0 0 6px' }}>
                  {report.title}
                </h3>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>
                  {report.description}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  paddingTop: '14px',
                  borderTop: '1px solid var(--border-color)',
                  fontSize: '12px'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)' }}>
                  <MapPin size={14} color="var(--primary)" />
                  <span style={{ fontWeight: 500 }}>{report.location?.address} ({report.location?.ward})</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {report.assignedWorker?.name && (
                    <span style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '12px' }}>
                      Assigned Officer: {report.assignedWorker.name}
                    </span>
                  )}
                  <button
                    className="btn btn-sm btn-secondary"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectReport(report);
                    }}
                    style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                  >
                    <Eye size={13} /> View Timeline
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

