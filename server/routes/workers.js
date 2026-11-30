import express from 'express';
import User from '../models/User.js';
import Report from '../models/Report.js';
import WasteRequest from '../models/WasteRequest.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all field workers with task load summary
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const workers = await User.find({ role: 'worker' }).select('-password');
    
    // Count active tasks for each worker
    const enriched = await Promise.all(
      workers.map(async (w) => {
        const assignedReportsCount = await Report.countDocuments({
          'assignedWorker.workerId': w._id,
          status: { $in: ['Assigned', 'In Progress', 'Reopened'] }
        });
        const completedReportsCount = await Report.countDocuments({
          'assignedWorker.workerId': w._id,
          status: 'Resolved'
        });
        const wasteTasksCount = await WasteRequest.countDocuments({
          'assignedWorker.workerId': w._id,
          status: { $in: ['Assigned', 'Scheduled'] }
        });

        return {
          ...w.toObject(),
          activeTasks: assignedReportsCount + wasteTasksCount,
          completedTasks: completedReportsCount
        };
      })
    );

    res.json(enriched);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Provision new field worker (Admin Only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {

    const { name, email, password, phone, assignedZone, skills } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'A user with this email already exists.' });
    }

    const worker = new User({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'worker',
      phone: phone || '',
      assignedZone: assignedZone || '',
      skills: Array.isArray(skills) ? skills : []
    });

    await worker.save();
    res.status(201).json(worker.toObject({ transform: (doc, ret) => { delete ret.password; return ret; } }));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update worker status or assigned sector
router.patch('/:id/status', protect, authorize('admin', 'worker'), async (req, res) => {
  try {
    // Only worker self or admin can update status
    if (req.user.role === 'worker' && req.user._id.toString() !== req.params.id) return res.status(403).json({ error: 'Workers can update only their own status.' });

    const { workerStatus, assignedZone } = req.body;
    const worker = await User.findById(req.params.id);
    if (!worker || worker.role !== 'worker') {
      return res.status(404).json({ error: 'Worker record not found.' });
    }
    if (workerStatus) {
      if (!['Available', 'On Duty', 'On Leave'].includes(workerStatus)) {
        return res.status(400).json({ error: 'Invalid worker status value.' });
      }
      worker.workerStatus = workerStatus;
    }
    if (assignedZone) worker.assignedZone = assignedZone;
    await worker.save();
    res.json(worker);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
