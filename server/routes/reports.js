import express from 'express';
import Report from '../models/Report.js';
import User from '../models/User.js';
import { AuditLog, Notification } from '../models/SystemLogs.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all reports with optional filtering
router.get('/', protect, async (req, res) => {
  try {
    const { category, status, severity, ward, workerId, reportedBy, search } = req.query;
    const filter = {};

    if (req.user.role === 'citizen') {
      filter['reportedBy.userId'] = req.user._id;
    } else if (req.user.role === 'worker') {
      filter['assignedWorker.workerId'] = req.user._id;
    }

    if (category && category !== 'All') filter.category = category;
    if (status && status !== 'All') filter.status = status;
    if (severity && severity !== 'All') filter.severity = severity;
    if (ward && ward !== 'All') filter['location.ward'] = ward;
    if (req.user.role === 'admin') {
      if (workerId) filter['assignedWorker.workerId'] = workerId;
      if (reportedBy) filter['reportedBy.userId'] = reportedBy;
    }
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { 'location.address': { $regex: search, $options: 'i' } },
        { 'location.landmark': { $regex: search, $options: 'i' } }
      ];
    }

    const reports = await Report.find(filter).sort({ createdAt: -1 });
    res.json(reports);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single report
router.get('/:id', protect, async (req, res) => {
  try {
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (req.user.role === 'citizen' && report.reportedBy?.userId?.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'You can only view your own reports.' });
    if (req.user.role === 'worker' && report.assignedWorker?.workerId?.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'You can only view assigned tasks.' });
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Helper to validate server-side image payloads (format & size <= 10MB)
function validateImagePayload(imgString, maxSizeMB = 10) {
  if (!imgString || typeof imgString !== 'string') return false;
  if (imgString.startsWith('http://') || imgString.startsWith('https://')) return true;
  const match = imgString.match(/^data:image\/(jpeg|jpg|png|webp|gif|svg\+xml);base64,/i);
  if (!match) return false;
  const base64Content = imgString.split(',')[1] || '';
  const sizeInBytes = (base64Content.length * 3) / 4;
  return sizeInBytes <= maxSizeMB * 1024 * 1024;
}

// Create new report
router.post('/', protect, authorize('citizen', 'admin'), async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      severity,
      priority,
      estimatedVolume,
      hazardFlags,
      location,
      geoGeometry,
      images,
      reportedBy
    } = req.body;

    if (!title || !description || !category || !location || !location.address) {
      return res.status(400).json({ error: 'Title, description, category, and address are required' });
    }

    // Validate server-side image uploads if provided
    if (Array.isArray(images) && images.length > 0) {
      for (const img of images) {
        if (!validateImagePayload(img, 10)) {
          return res.status(400).json({
            error: 'Invalid image format or image exceeds 10MB limit. Permitted formats: JPEG, PNG, WebP, GIF, SVG.'
          });
        }
      }
    }

    // Determine actual reporter identity (prefer token if available, fallback to payload)
    const reporterUserId = req.user?._id || reportedBy?.userId || null;
    const reporterName = req.user?.name || reportedBy?.name || 'Citizen Reporter';
    const reporterEmail = req.user?.email || reportedBy?.email || '';
    const reporterPhone = req.user?.phone || reportedBy?.phone || '';

    const newReport = new Report({
      title: title.trim(),
      description: description.trim(),
      category,
      severity: severity || 'Medium',
      priority: priority || (severity === 'Critical' ? 'Urgent' : 'Medium'),
      estimatedVolume: estimatedVolume || '',
      hazardFlags: Array.isArray(hazardFlags) ? hazardFlags : [],
      location: {
        address: location.address.trim(),
        landmark: location.landmark || '',
        ward: location.ward || '',
        pincode: location.pincode || '',
        lat: Number(location.lat),
        lng: Number(location.lng)
      },
      geoGeometry: geoGeometry || {
        type: 'Point',
        coordinates: [Number(location.lat), Number(location.lng)]
      },
      images: Array.isArray(images) ? images : [],
      reportedBy: {
        userId: reporterUserId,
        name: reporterName,
        email: reporterEmail,
        phone: reporterPhone
      },
      status: 'Pending Verification',
      timeline: [
        {
          status: 'Report Submitted',
          timestamp: new Date(),
          note: 'Incident logged by citizen with geo-tagged coordinates & description.',
          actorName: reporterName,
          actorRole: req.user?.role || 'citizen'
        }
      ],
      ecoPointsAwarded: 50
    });

    const savedReport = await newReport.save();

    // Reward citizen with 50 EcoPoints (only if user ID is known)
    if (reporterUserId && req.user.role === 'citizen') {
      await User.findByIdAndUpdate(reporterUserId, {
        $inc: { ecoPoints: 50 }
      });
    }

    // Create system notification for admins
    await Notification.create({
      title: 'New Environmental Report Submitted',
      message: `"${title}" reported in ${location.ward || 'the city'} (${category}).`,
      targetRole: 'admin',
      type: 'info',
      link: `/admin/reports`
    });

    // Create audit log
    await AuditLog.create({
      action: 'Report Created',
      actor: { name: reporterName, role: req.user?.role || 'citizen' },
      entityType: 'Report',
      entityId: savedReport._id.toString(),
      details: `New report "${title}" in ${category}`
    });

    res.status(201).json(savedReport);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin triage and assigned-worker progress updates.
router.patch('/:id/status', protect, authorize('admin', 'worker'), async (req, res) => {
  try {

    const { status, priority, note, actorName, actorRole } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    if (req.user.role === 'worker' && report.assignedWorker?.workerId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can update only your assigned complaint.' });
    }
    const allowedStatuses = ['Pending Verification', 'Verified', 'Assigned', 'In Progress', 'Resolved', 'Review Requested', 'Reopened', 'Rejected'];
    if (status && !allowedStatuses.includes(status)) return res.status(400).json({ error: 'Invalid complaint status.' });
    const transitions = {
      'Pending Verification': ['Verified', 'Rejected'],
      'Verified': ['Assigned', 'Rejected'],
      'Assigned': ['In Progress', 'Rejected'],
      'In Progress': [],
      'Resolved': [],
      'Review Requested': ['Reopened', 'Resolved', 'Rejected'],
      'Reopened': ['In Progress', 'Assigned', 'Rejected'],
      'Rejected': ['Pending Verification', 'Verified']
    };
    if (status && !transitions[report.status]?.includes(status)) {
      return res.status(400).json({ error: `Cannot move report from ${report.status} to ${status}.` });
    }
    if (req.user.role === 'admin' && status === 'In Progress') {
      return res.status(403).json({ error: 'Only the assigned field worker can start on-site work.' });
    }
    if (req.user.role === 'worker' && status !== 'In Progress') {
      return res.status(403).json({ error: 'Workers can move assigned complaints to In Progress or complete them with proof.' });
    }

    if (status) report.status = status;
    if (priority) report.priority = priority;

    const actor = req.user?.name || actorName || 'Admin';
    const role = req.user.role;

    report.timeline.push({
      status: status || 'Status Updated',
      timestamp: new Date(),
      note: note || `Report status transitioned to ${status}`,
      actorName: actor,
      actorRole: role
    });

    await report.save();

    await AuditLog.create({
      action: `Report Status: ${status}`,
      actor: { name: actor, role: role },
      entityType: 'Report',
      entityId: report._id.toString(),
      details: note || `Status updated to ${status}`
    });

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Assign worker to report (Admin Only)
router.patch('/:id/assign', protect, authorize('admin'), async (req, res) => {
  try {

    const { workerId, workerName, workerPhone, priority, note, actorName } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (!['Pending Verification', 'Verified', 'Assigned', 'Reopened'].includes(report.status)) {
      return res.status(400).json({ error: `Worker assignment is not available for reports with status: ${report.status}.` });
    }

    // Validate worker exists
    const worker = await User.findById(workerId);
    if (!worker || worker.role !== 'worker') {
      return res.status(400).json({ error: 'Invalid field worker specified.' });
    }

    report.assignedWorker = {
      workerId: worker._id,
      name: worker.name,
      phone: worker.phone || workerPhone || '',
      assignedAt: new Date()
    };
    report.status = 'Assigned';
    if (priority) report.priority = priority;

    const actor = req.user?.name || actorName || 'Operations Admin';

    report.timeline.push({
      status: 'Assigned to Field Worker',
      timestamp: new Date(),
      note: note || `Assigned to field officer ${worker.name}`,
      actorName: actor,
      actorRole: 'admin'
    });

    await report.save();

    // Notify worker
    await Notification.create({
      title: 'New Field Task Assigned',
      message: `You have been assigned to: ${report.title} (${report.location.ward})`,
      targetRole: 'worker',
      targetUserId: worker._id,
      type: 'task',
      link: `/worker/tasks`
    });

    await AuditLog.create({
      action: 'Worker Assigned',
      actor: { name: actor, role: 'admin' },
      entityType: 'Report',
      entityId: report._id.toString(),
      details: `Assigned to ${worker.name}`
    });

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Citizen disputes a resolution; admin must review before work can restart.
router.patch('/:id/review', protect, authorize('citizen'), async (req, res) => {
  try {
    const reason = String(req.body.reason || '').trim();
    if (reason.length < 10) return res.status(400).json({ error: 'Please describe why the issue remains unresolved (at least 10 characters).' });

    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.reportedBy?.userId?.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'You can review only your own reports.' });
    if (report.status !== 'Resolved') return res.status(400).json({ error: 'Review requests are available only after resolution.' });

    report.status = 'Review Requested';
    report.reviewRequest = {
      reason,
      requestedAt: new Date(),
      requestedBy: req.user._id,
      requestedByName: req.user.name
    };
    report.timeline.push({
      status: 'Review Requested',
      timestamp: new Date(),
      note: reason,
      actorName: req.user.name,
      actorRole: 'citizen'
    });
    await report.save();

    await Notification.create({
      title: 'Resolution Review Requested',
      message: `Citizen requested a review for "${report.title}".`,
      targetRole: 'admin',
      type: 'alert',
      link: '/admin/reports'
    });
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Citizen confirms resolution or requests another review through one controlled action.
router.patch('/:id/feedback', protect, authorize('citizen'), async (req, res) => {
  try {
    const satisfied = req.body.satisfied === true;
    const note = String(req.body.note || '').trim();
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    if (report.reportedBy?.userId?.toString() !== req.user._id.toString()) return res.status(403).json({ error: 'You can respond only to your own reports.' });
    if (report.status !== 'Resolved') return res.status(400).json({ error: 'Citizen resolution feedback is available only after resolution.' });
    if (!satisfied && note.length < 10) return res.status(400).json({ error: 'Please describe what remains unresolved (at least 10 characters).' });

    report.citizenFeedback = { satisfied, note, submittedAt: new Date() };
    if (!satisfied) {
      report.status = 'Review Requested';
      report.reviewRequest = { reason: note, requestedAt: new Date(), requestedBy: req.user._id, requestedByName: req.user.name };
    }
    report.timeline.push({
      status: satisfied ? 'Resolution Accepted by Citizen' : 'Review Requested',
      timestamp: new Date(),
      note: note || 'Citizen confirmed field resolution.',
      actorName: req.user.name,
      actorRole: 'citizen'
    });
    await report.save();

    if (!satisfied) {
      await Notification.create({
        title: 'Resolution Review Requested',
        message: `Citizen requested a review for "${report.title}".`,
        targetRole: 'admin',
        type: 'alert',
        link: '/admin/reports'
      });
    }
    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Worker resolve report with notes and after photo (Worker or Admin)
router.patch('/:id/resolve', protect, authorize('admin', 'worker'), async (req, res) => {
  try {
    const { workerNotes, actionsTaken, afterImage, workerName } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });

    // Prevent double resolution / duplicate point exploits
    if (report.status === 'Resolved') {
      return res.status(400).json({ error: 'This report is already resolved.' });
    }

    // Validate resolution after-image if provided
    if (afterImage && !validateImagePayload(afterImage, 10)) {
      return res.status(400).json({
        error: 'Invalid remediation image format or image exceeds 10MB limit. Permitted formats: JPEG, PNG, WebP, GIF, SVG.'
      });
    }

    // Authorization check: if authenticated as worker, must be the assigned worker
    if (req.user.role === 'worker' && report.assignedWorker?.workerId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'Unauthorized: You are not the assigned worker for this task.' });
    }
    if (report.status !== 'In Progress') {
      return res.status(400).json({ error: `Resolution is available only for active field work. Current status: ${report.status}.` });
    }

    const finalWorkerName = req.user?.name || workerName || report.assignedWorker?.name || 'Field Officer';

    report.status = 'Resolved';
    report.resolution = {
      resolvedAt: new Date(),
      workerNotes: workerNotes || 'Field action successfully completed and verified.',
      actionsTaken: actionsTaken || 'Remediation completed.',
      afterImage: afterImage || '',
      verifiedByAdmin: true
    };

    report.timeline.push({
      status: 'Work Completed & Resolved',
      timestamp: new Date(),
      note: workerNotes || 'Field officer concluded remediation work and uploaded verification proof.',
      actorName: finalWorkerName,
      actorRole: req.user?.role || 'worker'
    });

    // Award bonus 50 points to reporter for confirmed resolved issue (only once!)
    if (report.reportedBy?.userId && report.ecoPointsAwarded === 50) {
      await User.findByIdAndUpdate(report.reportedBy.userId, {
        $inc: { ecoPoints: 50 }
      });
      report.ecoPointsAwarded = 100;
    }

    await report.save();

    // Create notification for citizen
    if (report.reportedBy?.userId) {
      await Notification.create({
        title: 'Your Environmental Report was Resolved!',
        message: `"${report.title}" has been resolved by our field team. You earned +50 EcoPoints!`,
        targetRole: 'citizen',
        targetUserId: report.reportedBy.userId,
        type: 'success',
        link: `/citizen/reports`
      });
    }

    await AuditLog.create({
      action: 'Report Resolved',
      actor: { name: finalWorkerName, role: req.user?.role || 'worker' },
      entityType: 'Report',
      entityId: report._id.toString(),
      details: `Resolved: ${workerNotes || actionsTaken}`
    });

    res.json(report);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete report (Admin Only)
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {

    await Report.findByIdAndDelete(req.params.id);
    res.json({ message: 'Report removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
