import jwt from 'jsonwebtoken';
import User from '../models/User.js';

// Verify JWT and authenticate user
export const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ error: 'Access denied: No authentication token provided.' });
  }

  try {
    const secret = process.env.JWT_SECRET || 'ecotrack_super_secure_jwt_secret_key_2026_prod';
    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({ error: 'Session invalid: User record not found.' });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired: Please log in again.' });
    }
    return res.status(401).json({ error: 'Authentication failed: Invalid token.' });
  }
};

// Optional auth (allows unauthenticated reading if public, or identifies user if token provided)
export const optionalAuth = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (token) {
    try {
      const secret = process.env.JWT_SECRET || 'ecotrack_super_secure_jwt_secret_key_2026_prod';
      const decoded = jwt.verify(token, secret);
      const user = await User.findById(decoded.id).select('-password');
      if (user) req.user = user;
    } catch (e) {
      // Ignore in optional mode
    }
  }

  next();
};

// Role-based authorization
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: `Forbidden: Role '${req.user.role}' lacks permission for this operation.`
      });
    }
    next();
  };
};

export const requireAuth = [protect];
