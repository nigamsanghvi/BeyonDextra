import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'beyondextra_super_secure_jwt_secret_key_2026', {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });
};

const formatAuthPayload = (user, includeToken = false) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  avatar: user.avatar,
  bio: user.bio,
  phone: user.phone,
  location: user.location,
  xp: user.xp,
  level: user.level,
  streak: user.streak,
  badges: user.badges,
  twoFactorEnabled: user.twoFactorEnabled,
  notificationsEnabled: user.notificationsEnabled,
  accessibilitySettings: user.accessibilitySettings,
  createdAt: user.createdAt,
  ...(includeToken ? { token: generateToken(user._id) } : {}),
});

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide name, email, and password' });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ success: false, message: 'User already exists with this email' });
    }

    // Only allow learner or instructor self-registration; admin must be provisioned by admin
    const safeRole = role === 'instructor' ? 'instructor' : 'learner';

    const user = await User.create({
      name,
      email,
      password,
      role: safeRole,
    });

    res.status(201).json({
      success: true,
      data: formatAuthPayload(user, true),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({ success: false, message: 'Account is deactivated. Please contact support.' });
    }

    res.status(200).json({
      success: true,
      data: formatAuthPayload(user, true),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get currently logged-in user profile
// @route   GET /api/auth/me
// @access  Private
export const getCurrentUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    res.status(200).json({
      success: true,
      data: formatAuthPayload(user, false),
    });
  } catch (error) {
    next(error);
  }
};
