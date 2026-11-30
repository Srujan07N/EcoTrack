import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  FileText,
  MapPin,
  Plus,
  Recycle,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  Award,
  ChevronRight,
  Clock,
  Compass,
  Gift
} from 'lucide-react';
import StatusBadge from '../../components/common/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function CitizenHome({
  onReportClick,
  onViewMyReports,
  onViewMap,
  onSelectReport,
  onViewPoints,
  onViewEvents,
  onViewLeaderboard,
  refreshVersion = 0
}) {
  const { currentUser } = useAuth();
  const [reports, setReports] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.getReports({ reportedBy: currentUser?._id }),
      api.getEvents()
    ])
      .then(([userReports, communityEvents]) => {
        setReports(userReports);
        setEvents(communityEvents.slice(0, 4));
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [currentUser?._id, refreshVersion]);

  const activeCount = reports.filter((r) => !['Resolved', 'Rejected'].includes(r.status)).length;
  const resolvedCount = reports.filter((r) => r.status === 'Resolved').length;
  const ecoPoints = currentUser?.ecoPoints || 0;

  // Compute Gamification Honor Tier
  let tierName = 'Green Sentinel';
  let tierLevel = 1;
  let nextMilestone = 100;
  let prevMilestone = 0;

  if (ecoPoints >= 600) {
    tierName = 'Eco Earth Pioneer';
    tierLevel = 4;
    nextMilestone = 1000;
    prevMilestone = 600;
  } else if (ecoPoints >= 300) {
    tierName = 'Sustainability Champion';
    tierLevel = 3;
    nextMilestone = 600;
    prevMilestone = 300;
  } else if (ecoPoints >= 100) {
    tierName = 'Eco Guardian';
    tierLevel = 2;
    nextMilestone = 300;
    prevMilestone = 100;
  }

  const tierProgress = Math.min(
    100,
    Math.max(5, Math.round(((ecoPoints - prevMilestone) / (nextMilestone - prevMilestone)) * 100))
  );

  return (
    <div className="citizen-home" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Advanced Citizen Hero Banner */}
      <section
        className="card"
        style={{
          padding: '32px',
          background: 'linear-gradient(135deg, rgba(22, 101, 52, 0.12) 0%, rgba(13, 148, 136, 0.06) 100%)',
          borderColor: 'rgba(34, 197, 94, 0.3)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '24px',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <div style={{ maxWidth: '640px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '11px',
                fontWeight: 700,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: '#16A34A',
                backgroundColor: 'rgba(22, 163, 74, 0.12)',
                padding: '4px 10px',
                borderRadius: '999px'
              }}
            >
              <Sparkles size={12} /> CITIZEN CIVIC NETWORK • KARNATAKA
            </span>
          </div>

          <h1 style={{ fontSize: '30px', fontWeight: 800, color: 'var(--text-main)', letterSpacing: '-0.025em', lineHeight: 1.25, margin: 0 }}>
            Make your neighbourhood cleaner, healthier, and protected.
          </h1>

          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '10px', lineHeight: 1.6, marginBottom: '22px' }}>
            Report illegal dumping, drainage clogs, toxic burning, or hazardous spills. Follow municipal field triage in real time and earn redeemable civic rewards.
          </p>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <button className="btn btn-primary btn-lg" onClick={onReportClick} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(22, 101, 52, 0.2)' }}>
              <Plus size={18} /> Report an Incident
            </button>
            <button className="btn btn-secondary btn-lg" onClick={onViewMyReports} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              Track Active Incidents <ArrowRight size={16} />
            </button>
          </div>
        </div>

        {/* Honor Rank Progress Card */}
        <div
          className="card"
          style={{
            flex: '1 1 300px',
            maxWidth: '360px',
            padding: '20px',
            backgroundColor: 'var(--bg-main)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.06)',
            borderColor: 'var(--border-color)',
            borderRadius: '12px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div
                style={{
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #16A34A, #15803D)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '15px'
                }}
              >
                {currentUser?.name?.[0]?.toUpperCase() || 'C'}
              </div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {currentUser?.name || 'Citizen'}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                  {currentUser?.ward || 'Karnataka Ward'} • {tierName}
                </div>
              </div>
            </div>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '4px 10px',
                borderRadius: '999px',
                backgroundColor: 'rgba(234, 179, 8, 0.12)',
                color: '#A16207',
                fontSize: '12px',
                fontWeight: 700
              }}
            >
              <Trophy size={13} /> {ecoPoints} pts
            </span>
          </div>

          <div style={{ marginTop: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              <span>Tier {tierLevel}: {tierName}</span>
              <span>{nextMilestone - ecoPoints} pts to Tier {tierLevel + 1}</span>
            </div>
            <div style={{ width: '100%', height: '8px', borderRadius: '4px', backgroundColor: 'var(--border-color)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${tierProgress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, #16A34A, #EAB308)',
                  borderRadius: '4px',
                  transition: 'width 0.3s ease'
                }}
              />
            </div>
          </div>

          <div style={{ marginTop: '14px', paddingTop: '12px', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
              Badges: {currentUser?.badge || 'Civic Guardian'}
            </span>
            {(onViewLeaderboard || onViewPoints) && (
              <button
                className="btn btn-sm btn-subtle"
                onClick={onViewLeaderboard || onViewPoints}
                style={{ fontSize: '11px', padding: '4px 8px', display: 'flex', alignItems: 'center', gap: '4px' }}
              >
                <Trophy size={12} color="#D97706" /> City Leaderboard
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Citizen Telemetry KPI Strip */}
      <section className="citizen-stat-strip" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A' }}>
            <FileText size={20} />
          </div>
          <div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--text-main)', lineHeight: 1 }}>
              {reports.length}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Total Reports Filed
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.12)', color: '#2563EB' }}>
            <Target size={20} />
          </div>
          <div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#2563EB', lineHeight: 1 }}>
              {activeCount}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Active in Remediation
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.12)', color: '#16A34A' }}>
            <CheckCircle2 size={20} />
          </div>
          <div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#16A34A', lineHeight: 1 }}>
              {resolvedCount}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Confirmed Resolved
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(234, 179, 8, 0.12)', color: '#A16207' }}>
            <Sparkles size={20} />
          </div>
          <div>
            <div style={{ fontSize: '20px', fontWeight: 800, color: '#A16207', lineHeight: 1 }}>
              {ecoPoints}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Available Eco-Points
            </div>
          </div>
        </div>
      </section>

      {/* Action Deck Cards */}
      <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
        <button
          className="card"
          onClick={onReportClick}
          style={{
            padding: '20px',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: '1px solid rgba(22, 163, 74, 0.3)',
            backgroundColor: 'rgba(22, 163, 74, 0.03)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(22, 163, 74, 0.15)', color: '#16A34A' }}>
              <Plus size={20} />
            </div>
            <ArrowRight size={16} color="var(--primary)" />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              Log Environmental Hazard
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Instant AI classification for dumping, sewage, smoke, and hazardous waste.
            </div>
          </div>
        </button>

        <button
          className="card"
          onClick={onViewMyReports}
          style={{
            padding: '20px',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(37, 99, 235, 0.12)', color: '#2563EB' }}>
              <FileText size={20} />
            </div>
            <ArrowRight size={16} color="var(--text-muted)" />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              Track Remediation Pipeline
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Inspect dispatch notices, assigned officer notes, and verification sign-offs.
            </div>
          </div>
        </button>

        <button
          className="card"
          onClick={onViewMap}
          style={{
            padding: '20px',
            textAlign: 'left',
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            cursor: 'pointer',
            transition: 'all 0.2s ease'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(124, 58, 237, 0.12)', color: '#7C3AED' }}>
              <Compass size={20} />
            </div>
            <ArrowRight size={16} color="var(--text-muted)" />
          </div>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
              Geospatial Ward Map
            </div>
            <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
              Explore nearby community reports, hotspot clusters, and municipal boundaries.
            </div>
          </div>
        </button>

        {(onViewLeaderboard || onViewPoints) && (
          <button
            className="card"
            onClick={onViewLeaderboard || onViewPoints}
            style={{
              padding: '20px',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s ease'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ padding: '10px', borderRadius: '10px', backgroundColor: 'rgba(234, 179, 8, 0.15)', color: '#A16207' }}>
                <Trophy size={20} />
              </div>
              <ArrowRight size={16} color="var(--text-muted)" />
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)' }}>
                City Leaderboard & Standings
              </div>
              <div style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>
                Inspect top eco-citizens, ward rankings, and community stewardship standings.
              </div>
            </div>
          </button>
        )}
      </section>

      {/* Split Section: My Recent Reports & Community Drives */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: '20px' }}>
        {/* Reports Activity Stream */}
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header" style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                My Submitted Reports
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', margin: 0 }}>
                Live dispatch timeline and response verification
              </p>
            </div>
            <button className="btn btn-sm btn-secondary" onClick={onViewMyReports}>
              View All ({reports.length})
            </button>
          </div>

          <div style={{ padding: '8px 12px' }}>
            {loading ? (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '32px' }}>
                Loading your reports telemetry…
              </p>
            ) : reports.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 20px' }}>
                <FileText size={32} color="var(--text-muted)" style={{ margin: '0 auto 10px', opacity: 0.5 }} />
                <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-main)' }}>
                  No reports submitted yet
                </div>
                <p style={{ fontSize: '12px', color: 'var(--text-secondary)', maxWidth: '320px', margin: '6px auto 16px' }}>
                  Notice illegal dumping, sewage overflow, or toxic smoke? Report it to dispatch field officers.
                </p>
                <button className="btn btn-primary btn-sm" onClick={onReportClick}>
                  <Plus size={14} /> Submit First Report
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {reports.slice(0, 5).map((r) => (
                  <div
                    key={r._id}
                    onClick={() => onSelectReport(r)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-subtle)',
                      border: '1px solid var(--border-color)',
                      cursor: 'pointer',
                      transition: 'border-color 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                      <div
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor:
                            r.status === 'Resolved' ? '#16A34A' :
                            r.status === 'In Progress' ? '#2563EB' :
                            r.status === 'Rejected' ? '#DC2626' : '#D97706',
                          flexShrink: 0
                        }}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {r.title}
                        </div>
                        <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                          <MapPin size={10} /> {r.location?.address || r.location?.ward || 'Karnataka'} • {new Date(r.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                      <StatusBadge status={r.status} />
                      <ChevronRight size={14} color="var(--text-muted)" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Community Action Drives & Campaigns */}
        <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-main)', margin: 0 }}>
                Community Campaigns
              </h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px', margin: 0 }}>
                Volunteer drives & cleanup events
              </p>
            </div>
            {onViewEvents && (
              <button className="btn btn-sm btn-subtle" onClick={onViewEvents}>
                All Drives
              </button>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {events.length === 0 ? (
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', padding: '24px 0' }}>
                No active community drives scheduled. Check back soon!
              </p>
            ) : (
              events.map((e) => (
                <div
                  key={e._id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--bg-subtle)',
                    border: '1px solid var(--border-color)'
                  }}
                >
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '8px',
                      backgroundColor: 'rgba(22, 163, 74, 0.12)',
                      color: '#16A34A',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      lineHeight: 1.1,
                      flexShrink: 0
                    }}
                  >
                    <span style={{ fontSize: '13px', fontWeight: 800 }}>
                      {new Date(e.date).toLocaleDateString('en-IN', { day: '2-digit' })}
                    </span>
                    <span style={{ fontSize: '9px', fontWeight: 700, textTransform: 'uppercase' }}>
                      {new Date(e.date).toLocaleDateString('en-IN', { month: 'short' })}
                    </span>
                  </div>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {e.title}
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                      <MapPin size={10} /> {e.locationName || 'Karnataka'}
                    </div>
                  </div>

                  <div style={{ flexShrink: 0 }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: '999px',
                        backgroundColor: 'rgba(234, 179, 8, 0.12)',
                        color: '#A16207'
                      }}
                    >
                      +{e.pointsReward || 50} pts
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

