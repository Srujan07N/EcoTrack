import express from 'express';
import Report from '../models/Report.js';
import User from '../models/User.js';
import WasteRequest from '../models/WasteRequest.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

router.get('/overview', protect, authorize('admin'), async (req, res) => {
  try {
    const totalReports = await Report.countDocuments();
    const pendingVerification = await Report.countDocuments({ status: { $in: ['Pending Verification', 'Verified'] } });
    const inProgress = await Report.countDocuments({ status: { $in: ['Assigned', 'In Progress', 'Reopened'] } });
    const resolvedIssues = await Report.countDocuments({ status: 'Resolved' });
    const totalWasteRequests = await WasteRequest.countDocuments();
    const totalWorkers = await User.countDocuments({ role: 'worker' });
    const activeWorkers = await User.countDocuments({ role: 'worker', workerStatus: { $in: ['Available', 'On Duty'] } });

    // Category breakdown
    const categoryCounts = await Report.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Status breakdown
    const statusCounts = await Report.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Severity breakdown
    const severityCounts = await Report.aggregate([
      { $group: { _id: '$severity', count: { $sum: 1 } } }
    ]);

    // Ward breakdown
    const wardCounts = await Report.aggregate([
      { $group: { _id: '$location.ward', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 6 }
    ]);

    // Past 7 days trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const rawTrends = await Report.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 },
          resolved: {
            $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] }
          }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Generate complete 7 days list
    const trends = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dayStr = d.toISOString().split('T')[0];
      const dayName = d.toLocaleDateString('en-US', { weekday: 'short' });
      const found = rawTrends.find(t => t._id === dayStr);
      trends.push({
        date: dayStr,
        day: dayName,
        reported: found ? found.count : 0,
        resolved: found ? found.resolved : 0
      });
    }

    res.json({
      kpis: {
        totalReports,
        pendingVerification,
        inProgress,
        resolvedIssues,
        resolutionRate: totalReports > 0 ? Math.round((resolvedIssues / totalReports) * 100) : 0,
        totalWasteRequests,
        totalWorkers,
        activeWorkers,
        avgResolutionHours: 0
      },
      categoryCounts,
      statusCounts,
      severityCounts,
      wardCounts,
      trends
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
