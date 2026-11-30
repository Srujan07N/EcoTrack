import express from 'express';
import WasteRequest from '../models/WasteRequest.js';
import User from '../models/User.js';
import { AuditLog } from '../models/SystemLogs.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get all waste requests (filtered by user or status)
router.get('/', protect, async (req, res) => {
  try {
    const { userId, status, workerId } = req.query;
    const filter = {};

    // If authenticated citizen (not admin/worker), only allow viewing their own requests unless specified
    if (req.user.role === 'citizen') {
      filter['requester.userId'] = req.user._id;
    } else if (req.user.role === 'worker') {
      filter['assignedWorker.workerId'] = req.user._id;
    } else {
      if (userId) filter['requester.userId'] = userId;
    }

    if (status && status !== 'All') filter.status = status;
    if (workerId && req.user.role === 'admin') filter['assignedWorker.workerId'] = workerId;

    const requests = await WasteRequest.find(filter).sort({ createdAt: -1 });
    res.json(requests);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create waste request
router.post('/', protect, authorize('citizen'), async (req, res) => {
  try {
    const {
      requester,
      wasteType,
      estimatedWeight,
      pickupAddress,
      ward,
      location,
      preferredDate,
      preferredTimeSlot,
      specialInstructions
    } = req.body;

    if (!wasteType || !pickupAddress || !preferredDate) {
      return res.status(400).json({ error: 'Waste type, address and preferred date are required' });
    }
    const requestedDate = new Date(preferredDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(requestedDate.getTime()) || requestedDate < today) {
      return res.status(400).json({ error: 'Pickup date cannot be in the past.' });
    }

    const requesterUserId = req.user?._id || requester?.userId || null;
    const requesterName = req.user?.name || requester?.name || 'Citizen';
    const requesterEmail = req.user?.email || requester?.email || '';
    const requesterPhone = req.user?.phone || requester?.phone || '+91 98765 43210';

    const newRequest = new WasteRequest({
      requester: {
        userId: requesterUserId,
        name: requesterName,
        email: requesterEmail,
        phone: requesterPhone
      },
      wasteType,
      estimatedWeight: estimatedWeight || '10-20 kg',
      pickupAddress: pickupAddress.trim(),
      ward: ward || '',
      location: location || { lat: 12.9716, lng: 77.5946 },
      preferredDate: requestedDate,
      preferredTimeSlot: preferredTimeSlot || 'Morning (08:00 AM - 12:00 PM)',
      specialInstructions: specialInstructions || ''
    });

    const saved = await newRequest.save();

    // Reward citizen with 30 points
    if (requesterUserId) {
      await User.findByIdAndUpdate(requesterUserId, {
        $inc: { ecoPoints: 30 }
      });
    }

    await AuditLog.create({
      action: 'Waste Collection Requested',
      actor: { name: requesterName, role: req.user?.role || 'citizen' },
      entityType: 'WasteRequest',
      entityId: saved._id.toString(),
      details: `${wasteType} at ${pickupAddress}`
    });

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update waste request status or assign worker (Admin / Worker only)
router.patch('/:id', protect, authorize('admin', 'worker'), async (req, res) => {
  try {
    const { status, assignedWorker } = req.body;
    const request = await WasteRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Waste request not found' });
    if (req.user.role === 'worker' && request.assignedWorker?.workerId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: 'You can update only your assigned waste task.' });
    }
    if (req.user.role === 'worker' && assignedWorker) {
      return res.status(403).json({ error: 'Only administrators can assign waste tasks.' });
    }
    if (status && !['Requested', 'Scheduled', 'Assigned', 'Collected', 'Cancelled'].includes(status)) {
      return res.status(400).json({ error: 'Invalid waste request status.' });
    }
    if (req.user.role === 'admin' && status === 'Collected') {
      return res.status(403).json({ error: 'Only the assigned field worker can confirm collection.' });
    }
    if (req.user.role === 'worker' && status === 'Collected' && !['Assigned', 'Scheduled'].includes(request.status)) {
      return res.status(400).json({ error: `Collection can be confirmed only after assignment. Current status: ${request.status}.` });
    }
    const update = {};

    if (status) {
      update.status = status;
      if (status === 'Collected') update.collectedAt = new Date();
    }
    if (assignedWorker) update.assignedWorker = assignedWorker;

    const updated = await WasteRequest.findByIdAndUpdate(req.params.id, update, { new: true });

    res.json(updated);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
