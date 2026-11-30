import express from 'express';
import { Notification, Feedback, AuditLog } from '../models/SystemLogs.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get notifications
router.get('/notifications', protect, async (req, res) => {
  try {
    const role = req.user.role;
    const userId = req.user._id;

    const filter = {
      $or: [
        { targetRole: 'all' },
        { targetRole: role }
      ]
    };

    if (userId) {
      filter.$or.push({ targetUserId: userId });
    }

    const notifications = await Notification.find(filter).sort({ createdAt: -1 }).limit(25);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark notification as read
router.patch('/notifications/:id/read', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    const notif = await Notification.findById(req.params.id);
    if (notif && userId && !notif.readBy.includes(userId)) {
      notif.readBy.push(userId);
      await notif.save();
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mark all notifications as read for user
router.patch('/notifications/mark-all-read', protect, async (req, res) => {
  try {
    const userId = req.user._id;
    if (userId) {
      await Notification.updateMany(
        { readBy: { $ne: userId } },
        { $addToSet: { readBy: userId } }
      );
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get feedback list
router.get('/feedback', protect, async (req, res) => {
  try {
    const feedbackList = await Feedback.find().sort({ createdAt: -1 });
    res.json(feedbackList);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Submit feedback
router.post('/feedback', protect, async (req, res) => {
  try {
    const { userName, userEmail, category, rating, message } = req.body;
    if (!message) return res.status(400).json({ error: 'Feedback message is required.' });

    const authorName = req.user.name;
    const authorEmail = req.user.email;

    const feedback = new Feedback({
      userName: authorName,
      userEmail: authorEmail,
      category: category || 'Platform Usability',
      rating: Number(rating) || 5,
      message: message.trim()
    });
    const saved = await feedback.save();
    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get audit logs (Admin only)
router.get('/audit-logs', protect, authorize('admin'), async (req, res) => {
  try {

    const logs = await AuditLog.find().sort({ timestamp: -1 }).limit(50);
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
