import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  message: { type: String, required: true },
  targetRole: { type: String, enum: ['all', 'admin', 'citizen', 'worker'], default: 'all' },
  targetUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  type: { type: String, enum: ['info', 'alert', 'success', 'warning', 'task', 'reward'], default: 'info' },
  link: { type: String, default: '' },
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  createdAt: { type: Date, default: Date.now }
});

export const Notification = mongoose.model('Notification', notificationSchema);

const feedbackSchema = new mongoose.Schema({
  userName: { type: String, required: true },
  userEmail: { type: String, default: '' },
  category: { 
    type: String, 
    enum: ['Platform Usability', 'Response Quality', 'Field Worker Performance', 'Feature Request', 'Other'], 
    default: 'Platform Usability' 
  },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  message: { type: String, required: true },
  status: { type: String, enum: ['New', 'Reviewed', 'Addressed'], default: 'New' },
  createdAt: { type: Date, default: Date.now }
});

export const Feedback = mongoose.model('Feedback', feedbackSchema);

const auditLogSchema = new mongoose.Schema({
  action: { type: String, required: true },
  actor: {
    name: { type: String, default: 'Admin' },
    role: { type: String, default: 'admin' },
    email: { type: String, default: '' }
  },
  entityType: { type: String, default: 'Report' }, // Report, User, Theme, Event, Task
  entityId: { type: String, default: '' },
  details: { type: String, default: '' },
  timestamp: { type: Date, default: Date.now }
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
