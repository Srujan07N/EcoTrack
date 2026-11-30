import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  role: { 
    type: String, 
    enum: ['admin', 'citizen', 'worker'], 
    default: 'citizen' 
  },
  phone: { type: String, default: '' },
  avatar: { type: String, default: '' },
  ward: { type: String, default: '' },
  ecoPoints: { type: Number, default: 0 },
  badge: { type: String, default: 'Green Novice' },
  assignedZone: { type: String, default: '' }, // Karnataka district / taluk / zone / ward
  workerStatus: { type: String, enum: ['Available', 'On Duty', 'On Leave'], default: 'Available' },
  skills: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

// Pre-save password hashing with double-hashing protection
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  try {
    // Prevent double hashing if already a valid bcrypt hash ($2a, $2b, $2y)
    if (/^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(this.password)) {
      return next();
    }
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method with safe on-the-fly legacy migration
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password.startsWith('$2a$') && !this.password.startsWith('$2b$')) {
    if (this.password === candidatePassword) {
      // Auto-upgrade legacy password to bcrypt hash on successful authentication
      const salt = await bcrypt.genSalt(10);
      this.password = await bcrypt.hash(candidatePassword, salt);
      await this.save();
      return true;
    }
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

// Generate JWT token
userSchema.methods.generateAuthToken = function () {
  const secret = process.env.JWT_SECRET || 'ecotrack_super_secure_jwt_secret_key_2026_prod';
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  return jwt.sign(
    {
      id: this._id,
      role: this.role,
      email: this.email,
      name: this.name
    },
    secret,
    { expiresIn }
  );
};

const User = mongoose.model('User', userSchema);
export default User;
