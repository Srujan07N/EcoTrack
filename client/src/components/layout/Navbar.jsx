import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  ChevronDown,
  PlusCircle,
  Menu,
  LogOut,
  User,
  Shield,
  Palette,
  AlertTriangle,
  ClipboardList,
  Award,
  Info,
  CheckCheck,
  Clock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeProvider';
import { api } from '../../services/api';

export default function Navbar({
  activeTitle,
  onQuickReport,
  onToggleMobileMenu,
  onNavigateProfile,
  onNavigateSettings
}) {
  const { currentUser, logout } = useAuth();
  const { theme, updateThemePreview, saveThemeToDb } = useTheme();

  const [notifications, setNotifications] = useState([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [activeNotifFilter, setActiveNotifFilter] = useState('all');

  const notifRef = useRef(null);
  const userMenuRef = useRef(null);

  const currentUserId = currentUser?._id || currentUser?.id;

  // Load notifications
  const loadNotifications = () => {
    if (currentUser?.role) {
      api.getNotifications({ role: currentUser.role, userId: currentUserId })
        .then(setNotifications)
        .catch(() => {});
    }
  };

  useEffect(() => {
    loadNotifications();
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser) return undefined;
    const refreshNotifications = () => loadNotifications();
    window.addEventListener('ecotrack:data-changed', refreshNotifications);
    const pollingTimer = window.setInterval(refreshNotifications, 5000);
    return () => {
      window.removeEventListener('ecotrack:data-changed', refreshNotifications);
      window.clearInterval(pollingTimer);
    };
  }, [currentUser?._id, currentUser?.role]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event) {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifMenu(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleDarkMode = () => {
    const nextMode = theme.mode === 'dark' ? 'light' : 'dark';
    updateThemePreview({ mode: nextMode });
    saveThemeToDb({ ...theme, mode: nextMode }).catch(() => {});
  };

  const handleMarkAsRead = async (id) => {
    try {
      await api.markNotificationRead(id, currentUserId);
      setNotifications(prev => prev.map(n => {
        if (n._id === id) {
          const readBy = Array.isArray(n.readBy) ? [...n.readBy, currentUserId] : [currentUserId];
          return { ...n, readBy };
        }
        return n;
      }));
    } catch (e) {
      console.error(e);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.markAllNotificationsRead(currentUserId);
      setNotifications(prev => prev.map(n => {
        const readBy = Array.isArray(n.readBy) ? [...n.readBy, currentUserId] : [currentUserId];
        return { ...n, readBy };
      }));
    } catch (e) {
      console.error(e);
    }
  };

  const formatRelativeTime = (dateStr) => {
    if (!dateStr) return 'Recent';
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${Math.floor(diffHours / 24)}d ago`;
  };

  const getNotifIcon = (type) => {
    switch (type) {
      case 'alert':
        return <AlertTriangle size={14} style={{ color: '#DC2626' }} />;
      case 'task':
        return <ClipboardList size={14} style={{ color: '#2563EB' }} />;
      case 'reward':
        return <Award size={14} style={{ color: 'var(--primary)' }} />;
      default:
        return <Info size={14} style={{ color: '#0284C7' }} />;
    }
  };

  const roleStyles = {
    admin: { bg: 'rgba(23, 107, 77, 0.12)', text: 'var(--primary)', label: 'Admin' },
    worker: { bg: 'rgba(37, 99, 235, 0.12)', text: '#2563EB', label: 'Field Worker' },
    citizen: { bg: 'rgba(217, 119, 6, 0.12)', text: '#D97706', label: 'Citizen' }
  };

  const currentRoleStyle = roleStyles[currentUser?.role || 'citizen'] || roleStyles.citizen;

  const isRead = (n) => Boolean(n.readBy && n.readBy.includes(currentUserId));
  const unreadCount = notifications.filter(n => !isRead(n)).length;

  const filteredNotifications = activeNotifFilter === 'unread'
    ? notifications.filter(n => !isRead(n))
    : notifications;

  return (
    <header
      className="main-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        position: 'sticky',
        top: 0,
        zIndex: 35,
        padding: '0 24px',
        height: '60px',
        borderBottom: '1px solid var(--border-color)',
        backgroundColor: 'var(--bg-surface)',
        backdropFilter: 'blur(12px)',
        boxShadow: '0 1px 3px rgba(0, 0, 0, 0.03)'
      }}
    >
      {/* Left: Mobile Toggle & Breadcrumbs with Live Pill */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          minWidth: 0,
          flexShrink: 1
        }}
      >
        <button
          type="button"
          onClick={onToggleMobileMenu}
          className="btn btn-sm btn-subtle"
          style={{ display: 'none', padding: '6px' }}
          id="mobile-nav-toggle"
          aria-label="Toggle navigation menu"
        >
          <Menu size={18} />
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap'
          }}
        >
          <span style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-muted)' }}>EcoTrack</span>
          <span style={{ color: 'var(--border-color)', fontSize: '12px' }}>/</span>
          <span
            style={{
              fontSize: '14px',
              fontWeight: 700,
              color: 'var(--text-main)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}
          >
            {activeTitle || 'Command Dashboard'}
          </span>

          <span
            className="live-badge"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '5px',
              fontSize: '10px',
              fontWeight: 700,
              padding: '2px 8px',
              borderRadius: '999px',
              marginLeft: '4px'
            }}
          >
            <span className="live-dot" /> LIVE
          </span>
        </div>
      </div>

      {/* Middle: Adaptive SaaS Command Search Bar */}
      <div
        style={{
          flex: '1 1 auto',
          maxWidth: '360px',
          minWidth: '160px',
          position: 'relative',
          display: 'flex',
          alignItems: 'center'
        }}
      >
        <Search size={14} style={{ position: 'absolute', left: '12px', color: 'var(--text-muted)', pointerEvents: 'none' }} />
        <input
          type="text"
          placeholder="Search incidents, officers, wards... (Press /)"
          className="form-control"
          style={{
            width: '100%',
            paddingLeft: '34px',
            paddingRight: '40px',
            paddingTop: '7px',
            paddingBottom: '7px',
            fontSize: '12px',
            borderRadius: '20px',
            border: '1px solid var(--border-color)',
            backgroundColor: 'var(--bg-subtle)',
            transition: 'all 0.15s ease'
          }}
        />
        <kbd
          style={{
            position: 'absolute',
            right: '10px',
            fontSize: '10px',
            fontWeight: 700,
            padding: '2px 6px',
            borderRadius: '4px',
            backgroundColor: 'var(--bg-surface)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-muted)'
          }}
        >
          ⌘K
        </kbd>
      </div>

      {/* Right Controls */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexShrink: 0
      }}>
        {/* Quick Report Button */}
        {onQuickReport && (
          <button
            onClick={onQuickReport}
            className="btn btn-sm btn-primary"
            style={{
              fontWeight: 600,
              whiteSpace: 'nowrap',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              boxShadow: '0 2px 8px rgba(22, 101, 52, 0.2)'
            }}
          >
            <PlusCircle size={14} /> <span className="btn-label">Log Incident</span>
          </button>
        )}

        {/* Theme Mode Toggle */}
        <button
          onClick={toggleDarkMode}
          className="btn btn-sm btn-subtle"
          title={`Switch to ${theme.mode === 'dark' ? 'Light' : 'Dark'} Mode`}
          style={{ padding: '6px', borderRadius: 'var(--radius-sm)' }}
          aria-label="Toggle theme mode"
        >
          {theme.mode === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        {/* Notifications Center Dropdown */}
        <div ref={notifRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="btn btn-sm btn-subtle"
            style={{ padding: '6px', position: 'relative' }}
            aria-label="View notifications"
          >
            <Bell size={15} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '2px',
                right: '2px',
                minWidth: '14px',
                height: '14px',
                padding: '0 3px',
                borderRadius: '7px',
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                fontSize: '9px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                lineHeight: 1
              }}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div style={{
              position: 'absolute',
              right: 0,
              top: 'calc(100% + 6px)',
              width: '340px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-color)',
              borderRadius: 'var(--radius)',
              boxShadow: 'var(--shadow-lg)',
              zIndex: 100,
              overflow: 'hidden'
            }}>
              {/* Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 12px',
                borderBottom: '1px solid var(--border-color)',
                backgroundColor: 'var(--bg-subtle)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-main)' }}>Notifications</span>
                  {unreadCount > 0 && (
                    <span style={{
                      fontSize: '10px',
                      fontWeight: 600,
                      backgroundColor: 'rgba(220, 38, 38, 0.12)',
                      color: '#DC2626',
                      padding: '1px 6px',
                      borderRadius: '10px'
                    }}>
                      {unreadCount} new
                    </span>
                  )}
                </div>

                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--primary)',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    <CheckCheck size={12} /> Mark all read
                  </button>
                )}
              </div>

              {/* Filter tabs */}
              <div style={{
                display: 'flex',
                borderBottom: '1px solid var(--border-color)',
                padding: '0 8px',
                backgroundColor: 'var(--bg-surface)'
              }}>
                <button
                  type="button"
                  onClick={() => setActiveNotifFilter('all')}
                  style={{
                    padding: '6px 10px',
                    border: 'none',
                    background: 'transparent',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: activeNotifFilter === 'all' ? 'var(--primary)' : 'var(--text-muted)',
                    borderBottom: activeNotifFilter === 'all' ? '2px solid var(--primary)' : '2px solid transparent'
                  }}
                >
                  All ({notifications.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveNotifFilter('unread')}
                  style={{
                    padding: '6px 10px',
                    border: 'none',
                    background: 'transparent',
                    fontSize: '11px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    color: activeNotifFilter === 'unread' ? 'var(--primary)' : 'var(--text-muted)',
                    borderBottom: activeNotifFilter === 'unread' ? '2px solid var(--primary)' : '2px solid transparent'
                  }}
                >
                  Unread ({unreadCount})
                </button>
              </div>

              {/* Notification List */}
              <div style={{ maxHeight: '280px', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                {filteredNotifications.length === 0 ? (
                  <div style={{ padding: '24px 16px', textAlign: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
                    No {activeNotifFilter === 'unread' ? 'unread ' : ''}notifications at this time.
                  </div>
                ) : (
                  filteredNotifications.map((n) => {
                    const itemIsRead = isRead(n);
                    return (
                      <div
                        key={n._id}
                        onClick={() => !itemIsRead && handleMarkAsRead(n._id)}
                        style={{
                          padding: '10px 12px',
                          borderBottom: '1px solid var(--border-subtle)',
                          backgroundColor: itemIsRead ? 'transparent' : 'rgba(23, 107, 77, 0.04)',
                          cursor: itemIsRead ? 'default' : 'pointer',
                          display: 'flex',
                          gap: '10px',
                          alignItems: 'flex-start',
                          transition: 'background-color 0.15s ease'
                        }}
                      >
                        <div style={{
                          width: '26px',
                          height: '26px',
                          borderRadius: '6px',
                          backgroundColor: 'var(--bg-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          marginTop: '2px'
                        }}>
                          {getNotifIcon(n.type)}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px', marginBottom: '2px' }}>
                            <span style={{
                              fontWeight: itemIsRead ? 500 : 700,
                              color: 'var(--text-main)',
                              fontSize: '12px',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap'
                            }}>
                              {n.title}
                            </span>
                            <span style={{
                              fontSize: '10px',
                              color: 'var(--text-muted)',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '3px',
                              flexShrink: 0
                            }}>
                              <Clock size={10} /> {formatRelativeTime(n.createdAt)}
                            </span>
                          </div>
                          <div style={{
                            color: 'var(--text-secondary)',
                            fontSize: '11px',
                            lineHeight: 1.35
                          }}>
                            {n.message}
                          </div>
                        </div>

                        {!itemIsRead && (
                          <div style={{
                            width: '6px',
                            height: '6px',
                            borderRadius: '50%',
                            backgroundColor: 'var(--primary)',
                            flexShrink: 0,
                            marginTop: '6px'
                          }} />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Unified SaaS User Account Capsule Button */}
        <div ref={userMenuRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="btn btn-sm"
            style={{
              padding: '4px 10px 4px 6px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: 'var(--bg-subtle)',
              border: '1px solid var(--border-color)',
              borderRadius: '24px',
              cursor: 'pointer',
              transition: 'border-color 0.15s ease'
            }}
            aria-label="User account menu"
          >
            {/* Avatar Circle */}
            <div
              style={{
                width: '26px',
                height: '26px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #16A34A, #15803D)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '12px',
                fontWeight: 700,
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
              }}
            >
              {currentUser?.name?.[0]?.toUpperCase() || 'U'}
            </div>

            {/* Role Badge */}
            <span
              style={{
                fontSize: '9px',
                fontWeight: 700,
                padding: '2px 6px',
                borderRadius: '4px',
                backgroundColor: currentRoleStyle.bg,
                color: currentRoleStyle.text,
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}
            >
              {currentRoleStyle.label}
            </span>

            {/* User Name */}
            <span
              style={{
                fontSize: '12px',
                fontWeight: 600,
                maxWidth: '90px',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                color: 'var(--text-main)'
              }}
            >
              {currentUser?.name?.split(' ')[0] || 'Account'}
            </span>

            <ChevronDown size={13} style={{ opacity: 0.6, color: 'var(--text-muted)' }} />
          </button>

          {showUserMenu && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 8px)',
                width: '240px',
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-color)',
                borderRadius: '12px',
                boxShadow: '0 12px 32px rgba(0, 0, 0, 0.15)',
                padding: '6px',
                zIndex: 100
              }}
            >
              {/* User Header */}
              <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-main)' }}>
                  {currentUser?.name}
                </div>
                <div style={{ fontSize: '11px', color: 'var(--text-muted)', wordBreak: 'break-all', marginTop: '2px' }}>
                  {currentUser?.email}
                </div>
              </div>

              {/* Menu Links */}
              <div style={{ padding: '6px 0', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <button
                  onClick={() => {
                    if (onNavigateProfile) onNavigateProfile();
                    setShowUserMenu(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '8px 12px',
                    border: 'none',
                    borderRadius: '6px',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: 'var(--text-main)',
                    fontWeight: 500,
                    textAlign: 'left'
                  }}
                >
                  <User size={14} style={{ color: 'var(--primary)' }} />
                  <span>Profile & Security</span>
                </button>

                {onNavigateSettings && (
                  <button
                    onClick={() => {
                      onNavigateSettings();
                      setShowUserMenu(false);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      width: '100%',
                      padding: '8px 12px',
                      border: 'none',
                      borderRadius: '6px',
                      backgroundColor: 'transparent',
                      cursor: 'pointer',
                      fontSize: '12px',
                      color: 'var(--text-main)',
                      fontWeight: 500,
                      textAlign: 'left'
                    }}
                  >
                    <Palette size={14} style={{ color: 'var(--primary)' }} />
                    <span>Appearance & Brand</span>
                  </button>
                )}
              </div>

              {/* Sign Out Action */}
              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '6px', marginTop: '4px' }}>
                <button
                  onClick={() => {
                    logout();
                    setShowUserMenu(false);
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    width: '100%',
                    padding: '8px 12px',
                    border: 'none',
                    borderRadius: '6px',
                    backgroundColor: 'transparent',
                    cursor: 'pointer',
                    fontSize: '12px',
                    color: '#DC2626',
                    fontWeight: 600,
                    textAlign: 'left'
                  }}
                >
                  <LogOut size={14} />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
