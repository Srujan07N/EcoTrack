import React, { useState, useEffect } from 'react';
import {
  PlusCircle,
  FileText,
  Clock,
  CheckCircle2,
  Award,
  Calendar,
  MapPin,
  ArrowRight,
  Sparkles,
  Trophy
} from 'lucide-react';
import MetricCard from '../../components/common/MetricCard';
import StatusBadge from '../../components/common/StatusBadge';
import OSMInteractiveMap from '../../components/map/OSMInteractiveMap';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function CitizenDashboard({
  onReportClick,
  onViewMyReports,
  onViewMap,
  onSelectReport
}) {
  const { currentUser } = useAuth();
  const [myReports, setMyReports] = useState([]);
  const [allReports, setAllReports] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getReports({ reportedBy: currentUser?._id }),
      api.getReports(),
      api.getEvents()
    ])
      .then(([userReps, allReps, evts]) => {
        setMyReports(userReps);
        setAllReports(allReps);
        setEvents(evts.slice(0, 2));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentUser]);

  const activeReportsCount = myReports.filter(r => r.status !== 'Resolved' && r.status !== 'Rejected').length;
  const resolvedCount = myReports.filter(r => r.status === 'Resolved').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Welcome Banner */}
      <div className="card" style={{
        padding: '24px',
        backgroundColor: 'var(--bg-surface)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        borderLeft: '4px solid var(--primary)'
      }}>
        <div>
          <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Citizen Environmental Portal
          </span>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: 'var(--text-main)', marginTop: '2px' }}>
            Welcome back, {currentUser?.name}!
          </h1>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>
            Ward: <strong>{currentUser?.ward || 'Not set'}</strong> • Badge: <strong>{currentUser?.badge || 'Eco Champion'}</strong>
          </p>
        </div>

        <button
          className="btn btn-primary btn-lg"
          onClick={onReportClick}
          style={{ fontWeight: 600 }}
        >
          <PlusCircle size={16} /> Report an Environmental Issue
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid-4">
        <MetricCard
          title="My Reports"
          value={myReports.length}
          subtitle="Total issues submitted"
          icon={FileText}
        />
        <MetricCard
          title="Active Reports"
          value={activeReportsCount}
          subtitle="Being verified or in progress"
          icon={Clock}
          accentColor="#2563EB"
        />
        <MetricCard
          title="Resolved"
          value={resolvedCount}
          subtitle="Verified remediation on site"
          icon={CheckCircle2}
          accentColor="#16A34A"
        />
        <MetricCard
          title="Eco-Points"
          value={`${currentUser?.ecoPoints || 0} pts`}
          subtitle="Earn points & redeem green rewards"
          icon={Award}
          accentColor="#D97706"
          trend="+50 per report"
        />
      </div>

      {/* Split Section: Recent Reports & Upcoming Campaigns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
        {/* My Recent Reports */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header">
            <div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)' }}>
                My Recent Reports & Timeline
              </h3>
              <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                Track remediation progress in real-time
              </p>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={onViewMyReports}>
              View All
            </button>
          </div>

          <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {myReports.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>
                You have not filed any environmental reports yet. Click "Report an Environmental Issue" to get started!
              </div>
            ) : (
              myReports.slice(0, 4).map((r) => (
                <div
                  key={r._id}
                  onClick={() => onSelectReport(r)}
                  style={{
                    padding: '12px',
                    borderRadius: 'var(--radius-sm)',
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer'
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-main)', fontSize: '13px' }}>
                      {r.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                      {r.category} • {r.location?.address}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <StatusBadge status={r.status} />
                    <ArrowRight size={14} color="var(--text-muted)" />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Community Events */}
        <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)' }}>
              Upcoming Community Green Campaigns
            </h3>
            <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Join neighbors to clean and restore local water bodies & parks
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {events.map((e) => (
              <div
                key={e._id}
                style={{
                  padding: '12px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-surface)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <h4 style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', lineHeight: 1.3 }}>
                    {e.title}
                  </h4>
                  <span style={{ fontSize: '11px', fontWeight: 600, color: '#D97706' }}>
                    +{e.pointsReward} pts
                  </span>
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  📅 {new Date(e.date).toLocaleDateString()} at {e.time}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: '2px' }}>
                  📍 {e.locationName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Neighborhood Map Preview */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 600, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={16} /> Neighborhood Environmental Map
          </h3>
          <button className="btn btn-sm btn-subtle" onClick={onViewMap}>
            Full Interactive Map <ArrowRight size={13} />
          </button>
        </div>

        <OSMInteractiveMap
          reports={allReports}
          height="380px"
          onSelectReport={onSelectReport}
        />
      </div>
    </div>
  );
}
