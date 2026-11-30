import express from 'express';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.get('/users', protect, async (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Administrator role required.' });
  const users = await User.find({}).select('-password -__v').sort({ createdAt: -1 });
  res.json(users);
});

// Login with Email + Password or Demo Role
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    let user;

    if (email) {
      user = await User.findOne({ email }).select('+password');
      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password.' });
      }
      if (password) {
        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
          return res.status(401).json({ error: 'Invalid email or password.' });
        }
      }
    }

    if (!user) {
      return res.status(404).json({ error: 'No user account available. Please run db seed.' });
    }

    const token = user.generateAuthToken();

    res.json({
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        ward: user.ward,
        ecoPoints: user.ecoPoints,
        badge: user.badge,
        assignedZone: user.assignedZone,
        workerStatus: user.workerStatus
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Register new citizen
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, phone, ward } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ error: 'An account with this email already exists.' });
    }

    // Role cannot be escalated by client request
    const user = new User({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'citizen', // Strictly citizen on public registration
      phone: phone || '',
      ward: ward || ''
    });

    await user.save();
    const token = user.generateAuthToken();

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        ward: user.ward,
        ecoPoints: user.ecoPoints,
        badge: user.badge
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get current user profile (Protected)
router.get('/me', protect, async (req, res) => {
  res.json(req.user);
});

// Update profile / password (Protected)
router.put('/profile', protect, async (req, res) => {
  try {
    const { name, phone, ward, avatar, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = phone;
    if (ward) user.ward = ward;
    if (avatar !== undefined) user.avatar = avatar;

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: 'Current password is required to change password.' });
      }
      const isMatch = await user.comparePassword(currentPassword);
      if (!isMatch) {
        return res.status(400).json({ error: 'Current password verification failed.' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ error: 'New password must be at least 6 characters.' });
      }
      user.password = newPassword;
    }

    await user.save();

    res.json({
      user: {
        _id: user._id,
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        ward: user.ward,
        ecoPoints: user.ecoPoints,
        badge: user.badge
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// User profiles are private. Leaderboard uses a separate public projection.
router.get('/profile/:id', protect, async (req, res) => {
  if (req.user._id.toString() !== req.params.id && req.user.role !== 'admin') return res.status(403).json({ error: 'Access denied.' });
  const user = await User.findById(req.params.id).select('-password');
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json(user);
});

export default router;
