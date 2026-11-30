import React, { useEffect, useState } from 'react';
import { Bell, ChevronDown, FileText, Home, LogOut, Map, Menu, Moon, Plus, Recycle, Settings, Sun, Trash2, Trophy, UserRound, X, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../theme/ThemeProvider';
import { api } from '../../services/api';

export default function CitizenNavbar({ activeTab, onNavigate, onQuickReport }) {
  const { currentUser, logout } = useAuth();
  const { theme, updateThemePreview, saveThemeToDb } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const isDark = theme.mode === 'dark';
  const loadNotifications = () => api.getNotifications({ role: 'citizen', userId: currentUser?._id }).then(setNotifications).catch(() => {});
  useEffect(() => {
    if (!currentUser?._id) return undefined;
    loadNotifications();
    const timer = window.setInterval(loadNotifications, 5000);
    return () => window.clearInterval(timer);
  }, [currentUser?._id]);
  const links = [
    { id: 'citizen-home', label: 'Home', icon: Home },
    { id: 'citizen-myreports', label: 'My reports', icon: FileText },
    { id: 'citizen-map', label: 'Community map', icon: Map },
    { id: 'citizen-waste', label: 'Collection', icon: Trash2 },
    { id: 'citizen-events', label: 'Campaigns', icon: Recycle },
    { id: 'citizen-leaderboard', label: 'Leaderboard', icon: Trophy }
  ];

  const navigate = (id) => { onNavigate(id); setMobileOpen(false); };
  const toggleTheme = () => {
    const next = isDark ? 'light' : 'dark';
    updateThemePreview({ mode: next });
    saveThemeToDb({ ...theme, mode: next }).catch(() => {});
  };

  return (
    <header className="citizen-navbar">
      <div className="citizen-navbar-inner">
        <button className="citizen-brand" onClick={() => navigate('citizen-home')} aria-label="EcoTrack home">
          <img src="/ecotrack-icon.svg" alt="" /><span>Eco<span>Track</span></span>
        </button>
        <nav className={`citizen-nav-links ${mobileOpen ? 'open' : ''}`} aria-label="Citizen navigation">
          <div className="citizen-mobile-nav-head"><strong>EcoTrack</strong><button onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button></div>
          {links.map(({ id, label, icon: Icon }) => <button key={id} className={activeTab === id ? 'active' : ''} onClick={() => navigate(id)}><Icon size={15} />{label}</button>)}
        </nav>
        <div className="citizen-navbar-actions">
          <button
            className="citizen-points-chip"
            onClick={() => navigate('citizen-leaderboard')}
            title="View City Leaderboard"
            style={{ cursor: 'pointer', padding: '6px 12px', border: '1px solid rgba(234, 179, 8, 0.3)', background: 'rgba(234, 179, 8, 0.08)' }}
          >
            <Trophy size={14} color="#EAB308" />
            <strong style={{ fontSize: '12px', color: 'var(--text-main)' }}>{currentUser?.ecoPoints || 0}</strong>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>pts • Rank</span>
          </button>
          <button className="citizen-report-button" onClick={onQuickReport}><Plus size={15} /> Report issue</button>
          <button className="citizen-icon-button" onClick={toggleTheme} title="Toggle theme" aria-label="Toggle theme">{isDark ? <Sun size={17} /> : <Moon size={17} />}</button>
          <div className="citizen-notification-wrap"><button className="citizen-icon-button" onClick={() => setNotificationOpen(!notificationOpen)} aria-label="Notifications"><Bell size={17} />{notifications.length > 0 && <span className="citizen-notification-count">{notifications.length > 9 ? '9+' : notifications.length}</span>}</button>{notificationOpen && <div className="citizen-notification-menu"><strong>Notifications</strong>{notifications.length === 0 ? <p>No new notifications.</p> : notifications.slice(0, 6).map((item) => <div key={item._id}><b>{item.title}</b><span>{item.message}</span></div>)}</div>}</div>
          <div className="citizen-account-wrap">
            <button className="citizen-account" onClick={() => setAccountOpen(!accountOpen)}><span>{currentUser?.name?.[0] || 'C'}</span><b>{currentUser?.name?.split(' ')[0] || 'Citizen'}</b><ChevronDown size={14} /></button>
            {accountOpen && <div className="citizen-account-menu"><div className="citizen-account-summary"><strong>{currentUser?.name}</strong><small>{currentUser?.email}</small></div><button onClick={() => { setAccountOpen(false); navigate('citizen-settings'); }}><UserRound size={14} /> Profile</button><button onClick={() => { setAccountOpen(false); navigate('citizen-settings'); }}><Settings size={14} /> Settings</button><button onClick={logout}><LogOut size={14} /> Sign out</button></div>}
          </div>
          <button className="citizen-mobile-toggle" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Toggle navigation">{mobileOpen ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
    </header>
  );
}

