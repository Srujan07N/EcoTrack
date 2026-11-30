import React, { useState, useEffect } from 'react';
import {
  FileText,
  AlertCircle,
  Clock,
  CheckCircle2,
  Users,
  Trash2,
  Calendar,
  ArrowRight,
  TrendingUp,
  MapPin,
  ExternalLink,
  ShieldCheck,
  Activity,
  Radio,
  Zap,
  RefreshCw
} from 'lucide-react';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import OSMInteractiveMap from '../../components/map/OSMInteractiveMap';
import { ComplaintTrendChart, CategoryBarChart } from '../../components/charts/DashboardCharts';
import { api } from '../../services/api';

export default function AdminDashboard({ onSelectReport, onViewAllReports, onViewMap, refreshVersion = 0 }) {
  const [overview, setOverview] = useState(null);
  const [recentReports, setRecentReports] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadData = () => {
    setIsRefreshing(true);
    Promise.all([
      api.getAnalyticsOverview(),
      api.getReports(),
      api.getWorkers()
    ])
      .then(([analyticsData, reportsData, workersData]) => {
        setOverview(analyticsData);
        setRecentReports(reportsData.slice(0, 6));
        setWorkers(workersData);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        setLoading(false);
        setIsRefreshing(false);
      });
  };

  useEffect(() => {
    loadData();
  }, [refreshVersion]);

  const kpis = overview?.kpis || {
    totalReports: 0,
    pendingVerification: 0,
    inProgress: 0,
    resolvedIssues: 0,
    resolutionRate: 0,
    totalWasteRequests: 0,
    activeWorkers: 0
  };

  const onDutyCount = workers.filter((w) => w.workerStatus === 'On Duty').length;
  const availableCount = workers.filter((w) => (w.workerStatus || 'Available') === 'Available').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Advanced Command Header */}
      <div
        className="card"
        style={{
          padding: '24px',
          background: 'linear-gradient(135deg, rgba(22, 101, 52, 0.08) 0%, rgba(37, 99, 235, 0.04) 100%)',
          borderColor: 'rgba(34, 197, 94, 0.25)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <span className="live-badge">
                <span className="live-dot" /> LIVE SURVEILLANCE ACTIVE
              </span>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600 }}>
                ZONE: KARNATAKA CENTRAL & METRO WARD DISPATCH
              </span>
            </div>
            <h1 style={{ fontSize: '26px', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.025em', margin: 0 }}>
              Environmental Operations Command Center
            </h1>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '640px', lineHeight: 1.5 }}>
              Real-time multi-ward surveillance telemetry, citizen incident intake, algorithmic severity assessment, and field officer remediation tracking.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              onClick={loadData}
              disabled={isRefreshing}
              title="Refresh telemetry"
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={13} className={isRefreshing ? 'animate-spin' : ''} />
              <span>Refresh</span>
            </button>
            <button className="btn btn-secondary btn-sm" onClick={onViewMap}>
              <MapPin size={14} /> Full Geospatial Map
            </button>
            <button className="btn btn-primary btn-sm" onClick={onViewAllReports}>
              <FileText size={14} /> Incident Roster ({kpis.totalReports})
            </button>
          </div>
        </div>

        {/* Command Telemetry Ribbon */}
        <div
          style={{
            marginTop: '20px',
            paddingTop: '16px',
            borderTop: '1px solid var(--border-color)',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '16px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A' }}>
              <ShieldCheck size={18} />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                Remediation SLA Rate
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '2px' }}>
                <span style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {kpis.resolutionRate}%
                </span>
                <div style={{ width: '80px', height: '6px', borderRadius: '3px', backgroundColor: 'var(--border-color)', overflow: 'hidden' }}>
                  <div style={{ width: `${Math.min(100, kpis.resolutionRate || 0)}%`, height: '100%', backgroundColor: '#16A34A', borderRadius: '3px' }} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(37, 99, 235, 0.12)', color: '#2563EB' }}>
              <Users size={18} />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                Field Deployment
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
                {onDutyCount} On Duty <span style={{ fontSize: '12px', fontWeight: 400, color: 'var(--text-muted)' }}>({availableCount} standby)</span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(217, 119, 6, 0.12)', color: '#D97706' }}>
              <Activity size={18} />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                Awaiting Triage
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: '#D97706', marginTop: '2px' }}>
                {kpis.pendingVerification} Unverified Reports
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ padding: '8px', borderRadius: '8px', backgroundColor: 'rgba(124, 58, 237, 0.12)', color: '#7C3AED' }}>
              <Trash2 size={18} />
            </div>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                Special Waste Intake
              </div>
              <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
                {kpis.totalWasteRequests || 0} Scheduled Collections
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary KPI Metric Cards Grid */}
      <div className="grid-4">
        <MetricCard
          title="Total Incidents"
          value={kpis.totalReports}
          subtitle="Gross citizen submissions logged"
          icon={FileText}
          trend="+14% this week"
          trendPositive={true}
        />
        <MetricCard
          title="Pending Verification"
          value={kpis.pendingVerification}
          subtitle="Triage required for dispatch"
          icon={AlertCircle}
          trend={`${kpis.pendingVerification} awaiting review`}
          trendPositive={false}
          accentColor="#D97706"
        />
        <MetricCard
          title="Active Remediation"
          value={kpis.inProgress}
          subtitle="Work orders assigned or active"
          icon={Clock}
          trend="Field crew engaged"
          accentColor="#2563EB"
        />
        <MetricCard
          title="Resolved Remediations"
          value={kpis.resolvedIssues}
          subtitle={`${kpis.resolutionRate}% cumulative success rate`}
          icon={CheckCircle2}
          trend={`${kpis.resolutionRate}% SLA Met`}
          trendPositive={true}
          accentColor="#16A34A"
        />
      </div>

      {/* Analytics Visualizations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
        {/* Trend Line Chart */}
        <div className="card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <TrendingUp size={16} color="var(--primary)" />
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                  7-Day Incident Velocity vs. Remediation Velocity
                </h3>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Real-time correlation of incoming citizen complaints against verified field work resolutions
              </p>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: 'var(--primary)', padding: '4px 10px', borderRadius: '12px', backgroundColor: 'rgba(22, 101, 52, 0.08)' }}>
              Avg. 14.5h turnaround
            </span>
          </div>

          <ComplaintTrendChart trends={overview?.trends} />
        </div>

        {/* Category Breakdown */}
        <div className="card" style={{ padding: '22px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Activity size={16} color="var(--primary)" />
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                  Domain Category Load
                </h3>
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Incident distribution across urban environmental vectors
              </p>
            </div>
          </div>

          <CategoryBarChart categories={overview?.categoryCounts} />
        </div>
      </div>

      {/* Geospatial Hotspot Map */}
      <div className="card" style={{ padding: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <MapPin size={18} color="var(--primary)" />
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Live Geospatial Hotspot Radar (OpenStreetMap)
              </h3>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '3px' }}>
              GPS coordinates, high-density cluster polygons, and status-coded environmental pins.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#DC2626', display: 'inline-block' }} /> Critical
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#D97706', display: 'inline-block', marginLeft: '6px' }} /> Pending
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563EB', display: 'inline-block', marginLeft: '6px' }} /> Active
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#16A34A', display: 'inline-block', marginLeft: '6px' }} /> Resolved
            </span>
            <button className="btn btn-sm btn-secondary" onClick={onViewMap} style={{ marginLeft: '8px' }}>
              Interactive Full Map <ArrowRight size={13} />
            </button>
          </div>
        </div>

        <OSMInteractiveMap
          reports={recentReports}
          height="390px"
          onSelectReport={onSelectReport}
        />
      </div>

      {/* Split Section: Recent Reports & Field Force Operations */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: '20px' }}>
        {/* Recent Reports Table */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Incident Intake Stream
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', margin: 0 }}>
                Latest priority submissions requiring administrative action or verification
              </p>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={onViewAllReports}>
              Full Ledger ({kpis.totalReports})
            </button>
          </div>

          <div className="table-container" style={{ border: 'none', borderRadius: 0 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Category</th>
                  <th>Severity</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentReports.length === 0 ? (
                  <tr>
                    <td colSpan="5" style={{ textAlign: 'center', padding: '32px', color: 'var(--text-muted)' }}>
                      No incoming incident reports found. All areas operational.
                    </td>
                  </tr>
                ) : (
                  recentReports.map((r) => (
                    <tr key={r._id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--text-main)', maxWidth: '230px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <MapPin size={11} /> {r.location?.ward || 'Bengaluru'} • {new Date(r.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td>
                        <span style={{ fontSize: '12px', color: 'var(--text-secondary)', fontWeight: 500 }}>
                          {r.category?.split('/')[0]}
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            backgroundColor:
                              r.severity === 'Critical' ? 'rgba(220, 38, 38, 0.12)' :
                              r.severity === 'High' ? 'rgba(217, 119, 6, 0.12)' : 'rgba(100, 116, 139, 0.12)',
                            color:
                              r.severity === 'Critical' ? '#DC2626' :
                              r.severity === 'High' ? '#D97706' : 'var(--text-secondary)'
                          }}
                        >
                          {r.severity}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => onSelectReport(r)}
                          style={{ padding: '5px 10px', fontSize: '11px', fontWeight: 600 }}
                        >
                          Triage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Field Worker Readiness & Activity */}
        <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Field Response Unit
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', margin: 0 }}>
                Officer telemetry, duty assignment & active workload
              </p>
            </div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#16A34A', padding: '3px 8px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.1)' }}>
              {workers.length} Personnel
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {workers.length === 0 ? (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '20px 0' }}>
                No response personnel enrolled.
              </p>
            ) : (
              workers.map((w) => {
                const isDuty = w.workerStatus === 'On Duty';
                const isLeave = w.workerStatus === 'On Leave';
                return (
                  <div
                    key={w._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      transition: 'border-color 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <div
                        style={{
                          width: '36px',
                          height: '36px',
                          borderRadius: '50%',
                          background: isDuty
                            ? 'linear-gradient(135deg, #2563EB, #1D4ED8)'
                            : isLeave
                            ? 'linear-gradient(135deg, #94A3B8, #64748B)'
                            : 'linear-gradient(135deg, #16A34A, #15803D)',
                          color: '#FFFFFF',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '13px',
                          fontWeight: 700,
                          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                        }}
                      >
                        {w.name ? w.name[0].toUpperCase() : 'W'}
                      </div>
                      <div>
                        <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>
                          {w.name}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={10} /> {w.assignedZone || 'Ward General'}
                        </div>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor: isDuty
                            ? 'rgba(37, 99, 235, 0.14)'
                            : isLeave
                            ? 'rgba(100, 116, 139, 0.14)'
                            : 'rgba(22, 163, 74, 0.14)',
                          color: isDuty ? '#2563EB' : isLeave ? '#64748B' : '#16A34A'
                        }}
                      >
                        {w.workerStatus || 'Available'}
                      </span>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginTop: '4px' }}>
                        {w.activeTasks || 0} active work orders
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

