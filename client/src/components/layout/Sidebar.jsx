import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Map,
  Users,
  ClipboardList,
  Trash2,
  Calendar,
  Award,
  MessageSquare,
  Settings,
  History,
  PlusCircle,
  Trophy,
  ChevronLeft,
  ChevronRight,
  Shield,
  Activity,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Sidebar({
  activeTab,
  onTabChange,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile
}) {
  const { currentUser } = useAuth();
  const role = currentUser?.role || 'citizen';

  // Admin Grouped Navigation
  const adminGroups = [
    {
      title: 'Command Center',
      items: [
        { id: 'admin-dashboard', label: 'Operations Command', icon: LayoutDashboard },
        { id: 'admin-reports', label: 'Incident Triage', icon: FileText },
        { id: 'admin-map', label: 'Geospatial Radar', icon: Map }
      ]
    },
    {
      title: 'Remediation Fleet',
      items: [
        { id: 'admin-workers', label: 'Field Response Force', icon: Users },
        { id: 'admin-waste', label: 'Waste Collections', icon: Trash2 },
        { id: 'admin-events', label: 'Civic Campaigns', icon: Calendar }
      ]
    },
    {
      title: 'Administration',
      items: [
        { id: 'admin-users', label: 'Citizen Registry', icon: Shield },
        { id: 'admin-audit', label: 'Security Audit Logs', icon: History }
      ]
    }
  ];

  // Citizen Grouped Navigation (Leaderboard only, no rewards/vouchers)
  const citizenGroups = [
    {
      title: 'Community Action',
      items: [
        { id: 'citizen-home', label: 'Community Portal', icon: LayoutDashboard },
        { id: 'citizen-report', label: 'Report Incident', icon: PlusCircle, highlight: true },
        { id: 'citizen-myreports', label: 'My Report Stream', icon: FileText },
        { id: 'citizen-map', label: 'Geospatial Map', icon: Map },
        { id: 'citizen-waste', label: 'Waste Collection', icon: Trash2 }
      ]
    },
    {
      title: 'Civic Impact & Ranks',
      items: [
        { id: 'citizen-events', label: 'Green Campaigns', icon: Calendar },
        { id: 'citizen-leaderboard', label: 'City Leaderboard', icon: Trophy },
        { id: 'citizen-feedback', label: 'Municipal Feedback', icon: MessageSquare }
      ]
    }
  ];

  // Worker Grouped Navigation
  const workerGroups = [
    {
      title: 'Field Operations',
      items: [
        { id: 'worker-dashboard', label: 'Officer Console', icon: LayoutDashboard },
        { id: 'worker-tasks', label: 'Active Work Orders', icon: ClipboardList, highlight: true },
        { id: 'worker-map', label: 'Incident Coordinates', icon: Map }
      ]
    },
    {
      title: 'Remediation Records',
      items: [
        { id: 'worker-waste', label: 'Waste Intake Tasks', icon: Trash2 },
        { id: 'worker-history', label: 'Resolution History', icon: History }
      ]
    }
  ];

  const currentGroups = role === 'admin' ? adminGroups : (role === 'worker' ? workerGroups : citizenGroups);

  const handleNavClick = (tabId) => {
    onTabChange(tabId);
    if (isMobileOpen && onCloseMobile) {
      onCloseMobile();
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-label="Close navigation overlay"
        />
      )}

      <aside
        className={`app-sidebar ${isCollapsed ? 'collapsed' : ''} ${isMobileOpen ? 'mobile-open' : ''}`}
        style={{
          background: 'linear-gradient(180deg, #0c1a14 0%, #08120e 100%)',
          borderRight: '1px solid rgba(255, 255, 255, 0.08)',
          boxShadow: '4px 0 24px rgba(0, 0, 0, 0.25)'
        }}
      >
        {/* Brand Header */}
        <div
          className="app-sidebar-header"
          style={{
            justifyContent: isCollapsed ? 'center' : 'space-between',
            padding: isCollapsed ? '0 12px' : '0 18px',
            borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
            height: '60px'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div
              style={{
                width: '34px',
                height: '34px',
                borderRadius: '9px',
                background: 'linear-gradient(135deg, #16A34A 0%, #0D9488 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 10px rgba(22, 163, 74, 0.35)',
                flexShrink: 0
              }}
            >
              <img
                src="/ecotrack-icon.svg"
                alt="EcoTrack"
                style={{ width: '22px', height: '22px', filter: 'brightness(1.2)' }}
              />
            </div>

            {!isCollapsed && (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '-0.02em', color: '#FFFFFF', lineHeight: 1.2 }}>
                    Eco<span style={{ color: '#22C55E' }}>Track</span>
                  </span>
                  <span
                    style={{
                      fontSize: '9px',
                      fontWeight: 700,
                      letterSpacing: '0.06em',
                      backgroundColor: 'rgba(34, 197, 94, 0.15)',
                      color: '#4ADE80',
                      padding: '1px 5px',
                      borderRadius: '4px',
                      textTransform: 'uppercase'
                    }}
                  >
                    PRO
                  </span>
                </div>
                <span style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.45)', letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: '1px' }}>
                  {role === 'admin' ? 'Operations Command' : (role === 'worker' ? 'Field Force' : 'Citizen Platform')}
                </span>
              </div>
            )}
          </div>

          {/* Mobile close button */}
          {isMobileOpen && (
            <button
              onClick={onCloseMobile}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'rgba(255, 255, 255, 0.6)',
                cursor: 'pointer',
                padding: '4px'
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Grouped Navigation Region */}
        <div className="app-sidebar-nav" style={{ padding: '12px 10px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {currentGroups.map((group, gIdx) => (
            <div key={group.title || gIdx}>
              {/* Section Header Label */}
              {!isCollapsed && group.title && (
                <div
                  style={{
                    padding: '4px 10px 6px',
                    fontSize: '10px',
                    fontWeight: 700,
                    letterSpacing: '0.08em',
                    textTransform: 'uppercase',
                    color: 'rgba(255, 255, 255, 0.35)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  <span style={{ width: '4px', height: '4px', borderRadius: '50%', backgroundColor: 'rgba(34, 197, 94, 0.6)' }} />
                  {group.title}
                </div>
              )}

              {/* Group Items */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNavClick(item.id)}
                      className={`nav-item ${isActive ? 'active' : ''}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        width: '100%',
                        padding: isCollapsed ? '10px 0' : '9px 12px',
                        border: 'none',
                        borderRadius: '8px',
                        backgroundColor: isActive
                          ? 'rgba(34, 197, 94, 0.16)'
                          : item.highlight
                          ? 'rgba(34, 197, 94, 0.08)'
                          : 'transparent',
                        color: isActive
                          ? '#FFFFFF'
                          : item.highlight
                          ? '#86EFAC'
                          : 'rgba(255, 255, 255, 0.72)',
                        fontWeight: isActive ? 600 : 500,
                        cursor: 'pointer',
                        textAlign: 'left',
                        position: 'relative',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {/* Active Indicator Bar on Left */}
                      {isActive && (
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: '6px',
                            bottom: '6px',
                            width: '3px',
                            borderRadius: '0 3px 3px 0',
                            backgroundColor: '#22C55E',
                            boxShadow: '0 0 8px #22C55E'
                          }}
                        />
                      )}

                      <div
                        style={{
                          width: '28px',
                          height: '28px',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          backgroundColor: isActive ? 'rgba(34, 197, 94, 0.2)' : 'transparent',
                          color: isActive ? '#4ADE80' : 'inherit',
                          flexShrink: 0
                        }}
                      >
                        <Icon size={16} />
                      </div>

                      {!isCollapsed && (
                        <span style={{ fontSize: '13px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', letterSpacing: '-0.01em' }}>
                          {item.label}
                        </span>
                      )}

                      {/* Tooltip when collapsed */}
                      {isCollapsed && (
                        <div className="nav-tooltip" role="tooltip">
                          {item.label}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Fixed Bottom Profile & Collapse Toggle */}
        <div
          className="app-sidebar-footer"
          style={{
            justifyContent: isCollapsed ? 'center' : 'space-between',
            padding: isCollapsed ? '12px' : '14px 16px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            backgroundColor: 'rgba(0, 0, 0, 0.25)',
            backdropFilter: 'blur(8px)'
          }}
        >
          {!isCollapsed && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  background: 'linear-gradient(135deg, #16A34A, #15803D)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#FFFFFF',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                  flexShrink: 0,
                  border: '1px solid rgba(255, 255, 255, 0.2)'
                }}
              >
                {currentUser?.name?.[0]?.toUpperCase() || 'U'}
              </div>

              <div style={{ minWidth: 0, overflow: 'hidden' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#FFFFFF', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                  {currentUser?.name}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '1px' }}>
                  <span
                    style={{
                      fontSize: '9px',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      padding: '1px 5px',
                      borderRadius: '4px',
                      backgroundColor:
                        role === 'admin' ? 'rgba(34, 197, 94, 0.2)' :
                        role === 'worker' ? 'rgba(37, 99, 235, 0.2)' : 'rgba(234, 179, 8, 0.2)',
                      color:
                        role === 'admin' ? '#4ADE80' :
                        role === 'worker' ? '#60A5FA' : '#FBBF24'
                    }}
                  >
                    {role}
                  </span>
                  <span style={{ fontSize: '10px', color: 'rgba(255, 255, 255, 0.45)' }}>
                    {currentUser?.ward || 'HQ'}
                  </span>
                </div>
              </div>
            </div>
          )}

          <button
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            style={{
              background: 'rgba(255, 255, 255, 0.06)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: 'rgba(255, 255, 255, 0.7)',
              cursor: 'pointer',
              padding: '6px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.12)';
              e.currentTarget.style.color = '#FFFFFF';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.06)';
              e.currentTarget.style.color = 'rgba(255, 255, 255, 0.7)';
            }}
          >
            {isCollapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
          </button>
        </div>
      </aside>
    </>
  );
}

