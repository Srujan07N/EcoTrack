import express from 'express';
import { Reward, Redemption } from '../models/Reward.js';
import User from '../models/User.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Get rewards catalog
router.get('/', async (req, res) => {
  try {
    const rewards = await Reward.find();
    res.json(rewards);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Leaderboard (Top Citizens by EcoPoints)
router.get('/leaderboard', async (req, res) => {
  try {
    const topCitizens = await User.find({ role: 'citizen' })
      .select('name avatar ecoPoints badge ward')
      .sort({ ecoPoints: -1 })
      .limit(15);
    res.json(topCitizens);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Redeem reward (Atomic deduction & concurrency-safe)
router.post('/redeem', protect, authorize('citizen'), async (req, res) => {
  try {
    const targetUserId = req.user._id;
    const { rewardId } = req.body;

    if (!targetUserId || !rewardId) {
      return res.status(400).json({ error: 'User ID and Reward ID are required.' });
    }

    const reward = await Reward.findById(rewardId);
    if (!reward) {
      return res.status(404).json({ error: 'Reward not found.' });
    }

    if (reward.stock <= 0) {
      return res.status(400).json({ error: 'This reward is currently out of stock.' });
    }

    // Atomic conditional point deduction - guarantees balance never drops below required cost
    const updatedUser = await User.findOneAndUpdate(
      { _id: targetUserId, ecoPoints: { $gte: reward.pointsCost } },
      { $inc: { ecoPoints: -reward.pointsCost } },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(400).json({ error: `Insufficient Eco-Points. Required: ${reward.pointsCost}.` });
    }

    // Atomic stock decrement - guarantees stock never drops below 0
    const updatedReward = await Reward.findOneAndUpdate(
      { _id: rewardId, stock: { $gt: 0 } },
      { $inc: { stock: -1 } },
      { new: true }
    );

    if (!updatedReward) {
      // Rollback user points if reward went out of stock concurrently
      await User.findByIdAndUpdate(targetUserId, { $inc: { ecoPoints: reward.pointsCost } });
      return res.status(400).json({ error: 'This reward is currently out of stock.' });
    }

    const code = 'ECO-' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const redemption = new Redemption({
      userId: updatedUser._id,
      userName: updatedUser.name,
      rewardId: updatedReward._id,
      rewardTitle: updatedReward.title,
      pointsSpent: reward.pointsCost,
      code
    });

    await redemption.save();

    res.status(201).json({
      redemption,
      remainingPoints: updatedUser.ecoPoints
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get user redemptions
router.get('/user-redemptions/:userId', protect, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user._id.toString() !== req.params.userId) return res.status(403).json({ error: 'Access denied.' });
    const targetId = req.params.userId;
    const redemptions = await Redemption.find({ userId: targetId }).sort({ redeemedAt: -1 });
    res.json(redemptions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
