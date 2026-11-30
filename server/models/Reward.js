import mongoose from 'mongoose';

const rewardSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  category: {
    type: String,
    enum: ['Native Saplings', 'Eco Merchandise', 'Public Transit Pass', 'Compost Kit', 'Local Organic Voucher'],
    default: 'Native Saplings'
  },
  pointsCost: { type: Number, required: true },
  stock: { type: Number, default: 20 },
  iconName: { type: String, default: 'TreePine' },
  partner: { type: String, default: 'Green Urban Initiative' }
});

const redemptionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  userName: { type: String, required: true },
  rewardId: { type: mongoose.Schema.Types.ObjectId, ref: 'Reward', required: true },
  rewardTitle: { type: String, required: true },
  pointsSpent: { type: Number, required: true },
  code: { type: String, required: true },
  status: { type: String, enum: ['Issued', 'Claimed', 'Expired'], default: 'Issued' },
  redeemedAt: { type: Date, default: Date.now }
});

export const Reward = mongoose.model('Reward', rewardSchema);
export const Redemption = mongoose.model('Redemption', redemptionSchema);
