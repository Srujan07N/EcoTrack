const API_BASE = 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;
  const token = localStorage.getItem('ecotrack_token');
  
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...options.headers
  };

  const config = {
    ...options,
    headers
  };

  try {
    const res = await fetch(url, config);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `HTTP error ${res.status}`);
    }
    if (typeof window !== 'undefined' && (options.method || 'GET').toUpperCase() !== 'GET') {
      window.dispatchEvent(new CustomEvent('ecotrack:data-changed', { detail: { endpoint, method: options.method || 'GET' } }));
    }
    return data;
  } catch (error) {
    console.error(`[API Error] ${endpoint}:`, error);
    throw error;
  }
}

export const api = {
  // Auth & Users
  login: (credentials) => request('/auth/login', { method: 'POST', body: JSON.stringify(credentials) }),
  register: (userData) => request('/auth/register', { method: 'POST', body: JSON.stringify(userData) }),
  getProfile: (id) => request(`/auth/profile/${id}`),
  getUsers: () => request('/auth/users'),
  getWards: (search = '') => request(`/locations/wards${search ? `?search=${encodeURIComponent(search)}` : ''}`),
  getLocations: (search = '') => request(`/locations/search${search ? `?q=${encodeURIComponent(search)}` : ''}`),
  updateProfile: (data) => request('/auth/profile', { method: 'PUT', body: JSON.stringify(data) }),

  // Reports
  getReports: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/reports${query ? `?${query}` : ''}`);
  },
  getReport: (id) => request(`/reports/${id}`),
  createReport: (reportData) => request('/reports', { method: 'POST', body: JSON.stringify(reportData) }),
  updateReportStatus: (id, data) => request(`/reports/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),
  assignWorker: (id, data) => request(`/reports/${id}/assign`, { method: 'PATCH', body: JSON.stringify(data) }),
  resolveReport: (id, data) => request(`/reports/${id}/resolve`, { method: 'PATCH', body: JSON.stringify(data) }),
  requestReportReview: (id, data) => request(`/reports/${id}/review`, { method: 'PATCH', body: JSON.stringify(data) }),
  submitReportFeedback: (id, data) => request(`/reports/${id}/feedback`, { method: 'PATCH', body: JSON.stringify(data) }),
  deleteReport: (id) => request(`/reports/${id}`, { method: 'DELETE' }),

  // Workers
  getWorkers: () => request('/workers'),
  createWorker: (data) => request('/workers', { method: 'POST', body: JSON.stringify(data) }),
  updateWorkerStatus: (id, data) => request(`/workers/${id}/status`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Waste Requests
  getWasteRequests: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/waste${query ? `?${query}` : ''}`);
  },
  createWasteRequest: (data) => request('/waste', { method: 'POST', body: JSON.stringify(data) }),
  updateWasteRequest: (id, data) => request(`/waste/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),

  // Events
  getEvents: () => request('/events'),
  createEvent: (data) => request('/events', { method: 'POST', body: JSON.stringify(data) }),
  joinEvent: (id, data) => request(`/events/${id}/join`, { method: 'POST', body: JSON.stringify(data) }),
  updateEventAttendance: (eventId, participantId, attendanceStatus, attendanceNote = '') => request(`/events/${eventId}/participants/${participantId}/attendance`, { method: 'PATCH', body: JSON.stringify({ attendanceStatus, attendanceNote }) }),

  // Rewards & Leaderboard
  getRewards: () => request('/rewards'),
  getLeaderboard: () => request('/rewards/leaderboard'),
  redeemReward: (data) => request('/rewards/redeem', { method: 'POST', body: JSON.stringify(data) }),
  getUserRedemptions: (userId) => request(`/rewards/user-redemptions/${userId}`),

  // Theme & Appearance
  getTheme: () => request('/theme'),
  updateTheme: (themeData) => request('/theme', { method: 'PUT', body: JSON.stringify(themeData) }),
  resetTheme: () => request('/theme/reset', { method: 'POST' }),

  // Analytics
  getAnalyticsOverview: () => request('/analytics/overview'),

  // System (Notifications, Feedback, Audit Logs)
  getNotifications: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/system/notifications${query ? `?${query}` : ''}`);
  },
  markNotificationRead: (id, userId) => request(`/system/notifications/${id}/read`, { method: 'PATCH', body: JSON.stringify({ userId }) }),
  markAllNotificationsRead: (userId) => request(`/system/notifications/mark-all-read`, { method: 'PATCH', body: JSON.stringify({ userId }) }),
  getFeedback: () => request('/system/feedback'),
  submitFeedback: (data) => request('/system/feedback', { method: 'POST', body: JSON.stringify(data) }),
  getAuditLogs: () => request('/system/audit-logs')
};
