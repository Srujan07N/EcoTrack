import React, { useState, useEffect } from 'react';
import {
  Search,
  Filter,
  PlusCircle,
  Eye,
  Trash2,
  CheckCircle,
  Clock,
  AlertTriangle,
  UserCheck
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { api } from '../../services/api';

export default function AdminReports({ onSelectReport, onNewReport, refreshVersion = 0 }) {
  const [reports, setReports] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedSeverity, setSelectedSeverity] = useState('All');

  const [allReportsForCount, setAllReportsForCount] = useState([]);

  const fetchReports = (silent = false) => {
    if (!silent) setLoading(true);
    Promise.all([
      api.getReports({
        category: selectedCategory,
        status: selectedStatus,
        severity: selectedSeverity,
        search
      }),
      api.getReports({}),
      api.getWorkers()
    ])
      .then(([repData, allData, workerData]) => {
        setReports(repData);
        setAllReportsForCount(allData);
        setWorkers(workerData);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReports(refreshVersion > 0);
  }, [selectedCategory, selectedStatus, selectedSeverity, refreshVersion]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchReports();
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to delete this environmental report?')) {
      await api.deleteReport(id);
      fetchReports();
    }
  };

  const countSource = allReportsForCount.length ? allReportsForCount : reports;
  const statusCounts = {
    all: countSource.length,
    pending: countSource.filter(r => r.status === 'Pending Verification').length,
    verified: countSource.filter(r => r.status === 'Verified').length,
    assigned: countSource.filter(r => r.status === 'Assigned').length,
    progress: countSource.filter(r => r.status === 'In Progress').length,
    resolved: countSource.filter(r => r.status === 'Resolved').length,
    reviewRequested: countSource.filter(r => r.status === 'Review Requested').length,
    reopened: countSource.filter(r => r.status === 'Reopened').length,
    rejected: countSource.filter(r => r.status === 'Rejected').length
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-main)', letterSpacing: '-0.02em' }}>
            Environmental Reports Registry
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Comprehensive directory of citizen incident filings, field investigations, and remediation status.
          </p>
        </div>

        <button className="btn btn-primary" onClick={onNewReport}>
          <PlusCircle size={14} /> Log Environmental Report
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="card" style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* Quick Status Tabs */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
          {[
            { id: 'All', label: 'All Incidents', count: statusCounts.all },
            { id: 'Pending Verification', label: 'Pending Verification', count: statusCounts.pending },
            { id: 'Verified', label: 'Verified', count: statusCounts.verified },
            { id: 'Assigned', label: 'Assigned to Field', count: statusCounts.assigned },
            { id: 'In Progress', label: 'In Progress', count: statusCounts.progress },
            { id: 'Resolved', label: 'Resolved & Remediated', count: statusCounts.resolved },
            { id: 'Review Requested', label: 'Review Requested', count: statusCounts.reviewRequested },
            { id: 'Reopened', label: 'Reopened', count: statusCounts.reopened },
            { id: 'Rejected', label: 'Rejected', count: statusCounts.rejected }
          ].map(tab => (
            <button
              key={tab.id}
              className={`btn btn-sm ${selectedStatus === tab.id ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setSelectedStatus(tab.id)}
            >
              {tab.label}
              <span style={{
                fontSize: '10px',
                padding: '1px 5px',
                borderRadius: '999px',
                backgroundColor: selectedStatus === tab.id ? 'rgba(255,255,255,0.2)' : 'var(--bg-subtle)'
              }}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search & Dropdown Filters */}
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
          <form onSubmit={handleSearchSubmit} style={{ flex: 1, minWidth: '240px', display: 'flex', gap: '6px' }}>
            <div style={{ position: 'relative', width: '100%' }}>
              <Search size={14} style={{ position: 'absolute', left: '10px', top: '10px', color: 'var(--text-muted)' }} />
              <input
                type="text"
                placeholder="Search title, description, address, landmark..."
                className="form-control"
                style={{ paddingLeft: '32px' }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-secondary">Search</button>
          </form>

          <select
            className="form-control"
            style={{ width: 'auto' }}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            <option value="Illegal Waste Dumping">Illegal Waste Dumping</option>
            <option value="Industrial Effluents / Water Pollution">Water Pollution</option>
            <option value="Plastic Litter Hotspot">Plastic Litter</option>
            <option value="Open Burning / Air Pollution">Air Pollution / Burning</option>
            <option value="Unauthorized Tree Cutting">Tree Cutting</option>
            <option value="Hazardous Chemical Spill">Hazardous Waste</option>
            <option value="Sewage Overflow">Sewage Overflow</option>
          </select>

          <select
            className="form-control"
            style={{ width: 'auto' }}
            value={selectedSeverity}
            onChange={(e) => setSelectedSeverity(e.target.value)}
          >
            <option value="All">All Severities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>
        </div>
      </div>

      {/* Reports Table */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID & Incident Title</th>
              <th>Category</th>
              <th>Severity</th>
              <th>Location & Ward</th>
              <th>Assigned Officer</th>
              <th>Date Filed</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  Loading reports from database...
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                  No reports matching current filter criteria.
                </td>
              </tr>
            ) : (
              reports.map((report) => (
                <tr
                  key={report._id}
                  onClick={() => onSelectReport(report)}
                  style={{ cursor: 'pointer' }}
                >
                  <td>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)', maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {report.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                      #{report._id.substring(report._id.length - 6)} • By {report.reportedBy?.name || 'Citizen'}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {report.category}
                    </span>
                  </td>
                  <td>
                    <span style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      backgroundColor: report.severity === 'Critical' ? 'rgba(220, 38, 38, 0.1)' : 'var(--bg-subtle)',
                      color: report.severity === 'Critical' ? '#DC2626' : 'var(--text-secondary)'
                    }}>
                      {report.severity}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontSize: '12px', color: 'var(--text-main)' }}>
                      {report.location?.ward}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', maxWidth: '180px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {report.location?.address}
                    </div>
                  </td>
                  <td>
                    {report.assignedWorker?.name ? (
                      <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--primary)' }}>
                        {report.assignedWorker.name}
                      </span>
                    ) : (
                      <span style={{ fontSize: '12px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        Unassigned
                      </span>
                    )}
                  </td>
                  <td>
                    <span style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>
                      {new Date(report.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={report.status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectReport(report);
                        }}
                      >
                        <Eye size={13} /> View
                      </button>
                      <button
                        className="btn btn-sm btn-subtle"
                        onClick={(e) => handleDelete(report._id, e)}
                        title="Delete report"
                        style={{ color: '#DC2626' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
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
