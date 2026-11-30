import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { useTheme } from './theme/ThemeProvider';
import Sidebar from './components/layout/Sidebar';
import Navbar from './components/layout/Navbar';
import CitizenNavbar from './components/layout/CitizenNavbar';
import ReportDetailModal from './components/reports/ReportDetailModal';
import ReportForm from './components/reports/ReportForm';

// Admin Views
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminReports from './pages/admin/AdminReports';
import AdminMapView from './pages/admin/AdminMapView';
import AdminWorkers from './pages/admin/AdminWorkers';
import AdminWasteRequests from './pages/admin/AdminWasteRequests';
import AdminEvents from './pages/admin/AdminEvents';
import AdminUsers from './pages/admin/AdminUsers';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import AppearanceSettings from './pages/admin/AppearanceSettings';

// Citizen Views
import CitizenHome from './pages/citizen/CitizenHome';
import CitizenMyReports from './pages/citizen/CitizenMyReports';
import CitizenWaste from './pages/citizen/CitizenWaste';
import CitizenEcoPoints from './pages/citizen/CitizenEcoPoints';

// Field Worker Views
import WorkerDashboard from './pages/worker/WorkerDashboard';
import WorkerTasks from './pages/worker/WorkerTasks';

// Common
import FeedbackView from './pages/common/FeedbackView';
import AuthView from './pages/common/AuthView';
import UserProfileView from './pages/common/UserProfileView';
import { api } from './services/api';

export default function App() {
  const { currentUser, loading } = useAuth();
  const role = currentUser?.role || 'citizen';

  // State
  const defaultTab = role === 'admin' ? 'admin-dashboard' : (role === 'worker' ? 'worker-dashboard' : 'citizen-home');
  const [activeTab, setActiveTab] = useState(() => {
    const savedTab = localStorage.getItem('ecotrack_active_tab');
    return savedTab === 'citizen-dashboard' ? 'citizen-home' : (savedTab || defaultTab);
  });
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState(null);
  const [showReportFormModal, setShowReportFormModal] = useState(false);
  const [workers, setWorkers] = useState([]);
  const [refreshVersion, setRefreshVersion] = useState(0);

  // Auto adjust tab when user or role changes
  useEffect(() => {
    if (!currentUser) return;
    const currentRole = currentUser.role || 'citizen';
    if (currentRole === 'admin' && !activeTab.startsWith('admin') && activeTab !== 'user-profile') {
      setActiveTab('admin-dashboard');
    } else if (currentRole === 'worker' && !activeTab.startsWith('worker') && activeTab !== 'user-profile') {
      setActiveTab('worker-dashboard');
    } else if (currentRole === 'citizen' && !activeTab.startsWith('citizen') && activeTab !== 'user-profile') {
      setActiveTab('citizen-myreports');
    }
  }, [currentUser?._id, currentUser?.id, role]);

  useEffect(() => {
    if (currentUser) localStorage.setItem('ecotrack_active_tab', activeTab);
  }, [activeTab, currentUser]);

  // Load workers for modals
  useEffect(() => {
    if (currentUser?.role === 'admin') {
      api.getWorkers().then(setWorkers).catch(() => {});
    }
  }, [currentUser]);

  const handleRefresh = () => {
    setRefreshVersion((version) => version + 1);
    if (currentUser?.role === 'admin') api.getWorkers().then(setWorkers).catch(() => {});
  };

  useEffect(() => {
    if (!currentUser) return undefined;
    window.addEventListener('ecotrack:data-changed', handleRefresh);
    const pollingTimer = window.setInterval(handleRefresh, 5000);
    return () => {
      window.removeEventListener('ecotrack:data-changed', handleRefresh);
      window.clearInterval(pollingTimer);
    };
  }, [currentUser?._id, currentUser?.role]);

  // Tab Title calculation
  const getTabTitle = () => {
    const titles = {
      'user-profile': 'User Profile & Account Settings',
      'admin-profile': 'Administrator Profile & Account',
      'admin-dashboard': 'Operations Command Dashboard',
      'admin-reports': 'Environmental Reports Registry',
      'admin-map': 'Geographical Hotspot Map',
      'admin-workers': 'Field Worker Management',
      'admin-waste': 'Waste Collection Dispatch',
      'admin-events': 'Environmental Events & Campaigns',
      'admin-users': 'User & Citizen Management',
      'admin-rewards': 'Eco-Points & Rewards Catalog',
      'admin-analytics': 'Analytics & Reports',
      'admin-notifications': 'System Notifications',
      'admin-feedback': 'Community Feedback & Reviews',
      'admin-settings': 'Appearance & Branding Settings',
      'admin-audit': 'System Audit Logs',

      'citizen-dashboard': 'Community Home',
      'citizen-home': 'Community Home',
      'citizen-report': 'Submit Environmental Report',
      'citizen-myreports': 'My Environmental Reports & Tracking',
      'citizen-map': 'Community Environmental Map',
      'citizen-waste': 'Doorstep Waste Collection',
      'citizen-events': 'Community Green Events',
      'citizen-points': 'My Eco-Points & Rewards',
      'citizen-leaderboard': 'City Leaderboard',
      'citizen-feedback': 'Citizen Feedback & Ratings',
      'citizen-settings': 'Profile & Account Settings',

      'worker-dashboard': 'Field Officer Operations Roster',
      'worker-tasks': 'My Assigned Tasks',
      'worker-map': 'Task Sector Map',
      'worker-waste': 'Waste Collection Tasks',
      'worker-history': 'Remediation Work History',
      'worker-settings': 'Profile & Account Settings'
    };
    return titles[activeTab] || 'Environmental Operations';
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'var(--bg-page)',
        color: 'var(--text-main)',
        fontSize: '14px',
        fontWeight: 500
      }}>
        Initializing EcoTrack Enterprise Suite...
      </div>
    );
  }

  // If not authenticated, render AuthView
  if (!currentUser) {
    return <AuthView />;
  }

  const isCitizen = currentUser.role === 'citizen';

  return (
    <div className={`app-shell ${isCitizen ? 'citizen-app-shell' : ''}`}>
      {/* Collapsible Left Sidebar */}
      {!isCitizen && <Sidebar
        activeTab={activeTab}
        onTabChange={(tabId) => {
          if (tabId === 'citizen-report') {
            setShowReportFormModal(true);
          } else {
            setActiveTab(tabId);
          }
        }}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />}

      {/* Main Application Area (Sticky header + Scrollable content) */}
      <div className="main-wrapper">
        {isCitizen ? (
          <CitizenNavbar
            activeTab={activeTab}
            onNavigate={setActiveTab}
            onQuickReport={() => setShowReportFormModal(true)}
          />
        ) : <Navbar
          activeTitle={getTabTitle()}
          onQuickReport={currentUser?.role === 'citizen' ? () => setShowReportFormModal(true) : undefined}
          onToggleMobileMenu={() => setIsMobileOpen(!isMobileOpen)}
          onNavigateProfile={() => setActiveTab('user-profile')}
          onNavigateSettings={null}
        />}

        <div className="main-scroll-area">
          <main className="main-content">
          {/* User Profile View (Shared for all roles) */}
          {(activeTab === 'user-profile' || activeTab === 'admin-profile') && (
            <UserProfileView />
          )}

          {/* Admin Routes */}
          {activeTab === 'admin-dashboard' && (
            <AdminDashboard refreshVersion={refreshVersion}
              onSelectReport={setSelectedReport}
              onViewAllReports={() => setActiveTab('admin-reports')}
              onViewMap={() => setActiveTab('admin-map')}
            />
          )}
          {activeTab === 'admin-reports' && (
            <AdminReports refreshVersion={refreshVersion}
              onSelectReport={setSelectedReport}
              onNewReport={() => setShowReportFormModal(true)}
            />
          )}
          {activeTab === 'admin-map' && (
            <AdminMapView refreshVersion={refreshVersion} onSelectReport={setSelectedReport} />
          )}
          {activeTab === 'admin-workers' && <AdminWorkers refreshVersion={refreshVersion} />}
          {activeTab === 'admin-waste' && <AdminWasteRequests refreshVersion={refreshVersion} />}
          {activeTab === 'admin-events' && <AdminEvents refreshVersion={refreshVersion} />}
          {activeTab === 'admin-users' && <AdminUsers refreshVersion={refreshVersion} />}
          {activeTab === 'admin-rewards' && <CitizenEcoPoints />}
          {activeTab === 'admin-analytics' && (
            <AdminDashboard refreshVersion={refreshVersion}
              onSelectReport={setSelectedReport}
              onViewAllReports={() => setActiveTab('admin-reports')}
              onViewMap={() => setActiveTab('admin-map')}
            />
          )}
          {activeTab === 'admin-feedback' && <FeedbackView />}
          {activeTab === 'admin-settings' && <AppearanceSettings />}
          {activeTab === 'admin-audit' && <AdminAuditLogs />}

          {/* Citizen Routes */}
          {activeTab === 'citizen-dashboard' && (
            <CitizenHome refreshVersion={refreshVersion}
              onReportClick={() => setShowReportFormModal(true)}
              onViewMyReports={() => setActiveTab('citizen-myreports')}
              onViewMap={() => setActiveTab('citizen-map')}
              onSelectReport={setSelectedReport}
              onViewLeaderboard={() => setActiveTab('citizen-leaderboard')}
              onViewEvents={() => setActiveTab('citizen-events')}
            />
          )}
          {activeTab === 'citizen-home' && (
            <CitizenHome refreshVersion={refreshVersion}
              onReportClick={() => setShowReportFormModal(true)}
              onViewMyReports={() => setActiveTab('citizen-myreports')}
              onViewMap={() => setActiveTab('citizen-map')}
              onSelectReport={setSelectedReport}
              onViewLeaderboard={() => setActiveTab('citizen-leaderboard')}
              onViewEvents={() => setActiveTab('citizen-events')}
            />
          )}
          {activeTab === 'citizen-myreports' && (
            <CitizenMyReports refreshVersion={refreshVersion}
              onSelectReport={setSelectedReport}
              onNewReport={() => setShowReportFormModal(true)}
            />
          )}
          {activeTab === 'citizen-map' && (
            <AdminMapView refreshVersion={refreshVersion} onSelectReport={setSelectedReport} />
          )}
          {activeTab === 'citizen-waste' && <CitizenWaste />}
          {activeTab === 'citizen-events' && <AdminEvents refreshVersion={refreshVersion} />}
          {activeTab === 'citizen-points' && <CitizenEcoPoints initialTab="rewards" />}
          {activeTab === 'citizen-leaderboard' && <CitizenEcoPoints initialTab="leaderboard" />}
          {activeTab === 'citizen-feedback' && <FeedbackView />}
          {activeTab === 'citizen-settings' && <UserProfileView />}

          {/* Field Worker Routes */}
          {activeTab === 'worker-dashboard' && (
            <WorkerDashboard refreshVersion={refreshVersion}
              onSelectTask={setSelectedReport}
              onViewMap={() => setActiveTab('worker-map')}
            />
          )}
          {activeTab === 'worker-tasks' && (
            <WorkerTasks refreshVersion={refreshVersion} onSelectTask={setSelectedReport} />
          )}
          {activeTab === 'worker-map' && (
            <AdminMapView refreshVersion={refreshVersion} onSelectReport={setSelectedReport} showCurrentLocationRoutes />
          )}
          {activeTab === 'worker-waste' && <AdminWasteRequests refreshVersion={refreshVersion} />}
          {activeTab === 'worker-history' && (
            <WorkerTasks refreshVersion={refreshVersion} onSelectTask={setSelectedReport} />
          )}
          {activeTab === 'worker-settings' && <UserProfileView />}
        </main>
        </div>
      </div>

      {/* Report Details Drawer / Modal */}
      {selectedReport && (
        <ReportDetailModal
          report={selectedReport}
          workers={workers}
          onClose={() => setSelectedReport(null)}
          onRefresh={handleRefresh}
        />
      )}

      {/* New Report Form Modal */}
      {showReportFormModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '900px' }}>
            <div className="modal-header">
              <h3 className="modal-title">File Environmental Incident Report</h3>
              <button
                className="btn btn-sm btn-subtle"
                onClick={() => setShowReportFormModal(false)}
              >
                ✕
              </button>
            </div>
            <div className="modal-body" style={{ padding: 0 }}>
              <ReportForm
                onSuccess={() => {
                  setShowReportFormModal(false);
                  handleRefresh();
                }}
                onCancel={() => setShowReportFormModal(false)}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
