import express from 'express';
import { randomInt } from 'crypto';
import Event from '../models/Event.js';
import User from '../models/User.js';
import { AuditLog } from '../models/SystemLogs.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get events. Admin sees full roster; citizens see only their own registration state.
router.get('/', protect, async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 }).populate('participants.userId', 'name email phone ward');
    res.json(events.map((event) => {
      const data = event.toObject();
      data.registeredCount = event.participants.length;
      if (req.user.role === 'admin') return data;
      data.participants = event.participants
        .filter((participant) => participant.userId?._id?.toString() === req.user._id.toString())
        .map((participant) => ({
          _id: participant._id,
          userId: participant.userId?._id,
          name: participant.name,
          registrationCode: participant.registrationCode,
          registeredAt: participant.registeredAt,
          attendanceStatus: participant.attendanceStatus,
          attendanceMarkedAt: participant.attendanceMarkedAt,
          pointsAwarded: participant.pointsAwarded,
          attendanceNote: participant.attendanceNote
        }));
      return data;
    }));
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create event (Admin only)
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {

    const { title, description, category, date, time, locationName, address, coordinates, maxParticipants, pointsReward } = req.body;
    if (!title || !description || !locationName) {
      return res.status(400).json({ error: 'Title, description, and location name are required.' });
    }
    const eventDate = new Date(date || Date.now() + 86400000 * 3);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(eventDate.getTime()) || eventDate < today) {
      return res.status(400).json({ error: 'Event date cannot be in the past.' });
    }

    const newEvent = new Event({
      title: title.trim(),
      description: description.trim(),
      category: category || 'Community Cleanup',
      date: eventDate,
      time: time || '08:00 AM - 11:30 AM',
      locationName: locationName.trim(),
      address: address || '',
      coordinates: coordinates || { lat: 12.9716, lng: 77.5946 },
      maxParticipants: Number(maxParticipants) || 50,
      pointsReward: Number(pointsReward) || 100
    });
    const saved = await newEvent.save();

    await AuditLog.create({
      action: 'Event Created',
      actor: { name: req.user?.name || 'Admin', role: 'admin' },
      entityType: 'Event',
      entityId: saved._id.toString(),
      details: `Created campaign: ${title}`
    });

    res.status(201).json(saved);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Join / Register for Event (Citizen)
const handleEventRegistration = async (req, res) => {
  try {
    const targetUserId = req.user?._id || req.body.userId;
    const targetUserName = req.user?.name || req.body.userName || 'Citizen Volunteer';

    if (!targetUserId) {
      return res.status(400).json({ error: 'User identification required to register.' });
    }

    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });

    const alreadyJoined = event.participants.some(p => p.userId?.toString() === targetUserId?.toString());
    if (alreadyJoined) {
      return res.status(400).json({ error: 'You are already registered for this event.' });
    }

    if (event.participants.length >= event.maxParticipants) {
      return res.status(400).json({ error: 'This campaign has reached maximum participant capacity.' });
    }

    event.participants.push({
      userId: targetUserId,
      name: targetUserName,
      registrationCode: String(randomInt(100000, 1000000)),
      registeredAt: new Date()
    });

    await event.save();

    res.json(event);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// Admin verifies physical attendance and awards event points once.
router.patch('/:id/participants/:participantId/attendance', protect, authorize('admin'), async (req, res) => {
  try {
    const attendanceStatus = req.body.attendanceStatus === 'No-show' ? 'No-show' : 'Attended';
    const attendanceNote = String(req.body.attendanceNote || '').trim().slice(0, 300);
    const event = await Event.findById(req.params.id);
    if (!event) return res.status(404).json({ error: 'Event not found' });
    const participant = event.participants.id(req.params.participantId);
    if (!participant) return res.status(404).json({ error: 'Registration not found' });

    const wasAttended = participant.attendanceStatus === 'Attended';
    participant.attendanceStatus = attendanceStatus;
    participant.attendanceMarkedAt = new Date();
    participant.attendanceNote = attendanceNote;
    const isAttended = attendanceStatus === 'Attended';
    if (isAttended && !participant.pointsAwarded) {
      await User.findByIdAndUpdate(participant.userId, { $inc: { ecoPoints: Number(event.pointsReward) || 0 } });
      participant.pointsAwarded = true;
    } else if (!isAttended && wasAttended && participant.pointsAwarded) {
      await User.findByIdAndUpdate(participant.userId, { $inc: { ecoPoints: -(Number(event.pointsReward) || 0) } });
      participant.pointsAwarded = false;
    }
    await event.save();
    res.json(event);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post('/:id/join', protect, authorize('citizen'), handleEventRegistration);
router.post('/:id/register', protect, authorize('citizen'), handleEventRegistration);

export default router;
