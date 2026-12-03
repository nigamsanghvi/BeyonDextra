import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const getJwtSecret = () => process.env.JWT_SECRET || 'beyondextra_super_secure_jwt_secret_key_2026';

const generateToken = (id) => {
  return jwt.sign({ id }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || '30d',
  });
};

const formatAuthPayload = (user, includeToken = false) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  status: user.status,
  authProvider: user.authProvider || 'local',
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
  careerInterests: user.careerInterests || [],
  skillLevel: user.skillLevel || 'beginner',
  leaderboardOptOut: Boolean(user.leaderboardOptOut),
  accessibilitySettings: user.accessibilitySettings,
  createdAt: user.createdAt,
  ...(includeToken ? { token: generateToken(user._id) } : {}),
});

// Short-lived in-memory store for one-time OAuth code exchange (prevents long-lived JWT in URL query params)
const pendingOAuthExchanges = new Map();

function getGoogleOAuthConfig(req) {
  const clientId = (process.env.GOOGLE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
  const clientOrigin = (
    process.env.CLIENT_URL ||
    `${req.protocol}://${req.get('host')}` ||
    'http://localhost:5173'
  )
    .split(',')[0]
    .trim()
    .replace(/\/+$/, '');
  const redirectUri = (
    process.env.GOOGLE_CALLBACK_URL ||
    `${req.protocol}://${req.get('host')}/api/auth/google/callback`
  ).trim();

  return {
    clientId,
    clientSecret,
    clientOrigin,
    redirectUri,
    configured: Boolean(clientId && clientSecret),
  };
}

function sanitizeReturnTo(returnTo) {
  if (typeof returnTo === 'string' && /^\/[a-zA-Z0-9/_-]*$/.test(returnTo)) {
    return returnTo;
  }
  return '/dashboard';
}

async function findOrCreateGoogleUser({ googleId, email, name }) {
  const normalizedEmail = email.toLowerCase().trim();
  let user = await User.findOne({ $or: [{ googleId }, { email: normalizedEmail }] });

  if (user) {
    if (user.status === 'inactive') {
      const err = new Error('Account is deactivated. Please contact support.');
      err.statusCode = 403;
      throw err;
    }
    let dirty = false;
    if (!user.googleId) {
      user.googleId = googleId;
      dirty = true;
    }
    if (user.authProvider === 'local') {
      user.authProvider = 'both';
      dirty = true;
    }
    if (!user.name && name) {
      user.name = name;
      dirty = true;
    }
    if (!user.avatar) {
      user.avatar = '🎓';
      dirty = true;
    }
    if (dirty) await user.save();
    return user;
  }

  user = await User.create({
    name: name || normalizedEmail.split('@')[0],
    email: normalizedEmail,
    googleId,
    authProvider: 'google',
    role: 'learner',
    avatar: '🎓',
  });
  return user;
}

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
      authProvider: 'local',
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
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (user.authProvider === 'google' && !user.password) {
      return res.status(401).json({
        success: false,
        message: 'This account uses Google Sign-In. Please click "Continue with Google".',
      });
    }

    if (!(await user.matchPassword(password))) {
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

// @desc    Check if Google OAuth is configured on the server
// @route   GET /api/auth/google/status
// @access  Public
export const getGoogleOAuthStatus = (req, res) => {
  const cfg = getGoogleOAuthConfig(req);
  res.status(200).json({
    success: true,
    data: {
      configured: cfg.configured,
      redirectUri: cfg.redirectUri,
      hasClientId: Boolean(cfg.clientId),
    },
  });
};

// @desc    Initiate Google OAuth 2.0 consent screen redirect
// @route   GET /api/auth/google
// @access  Public
export const startGoogleOAuth = (req, res) => {
  const cfg = getGoogleOAuthConfig(req);
  const returnTo = sanitizeReturnTo(req.query.returnTo);

  if (!cfg.configured) {
    return res.redirect(
      `${cfg.clientOrigin}/login?oauthError=${encodeURIComponent(
        'Google OAuth is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.'
      )}`
    );
  }

  const state = jwt.sign(
    { nonce: crypto.randomBytes(16).toString('hex'), returnTo },
    getJwtSecret(),
    { expiresIn: '10m' }
  );

  const params = new URLSearchParams({
    client_id: cfg.clientId,
    redirect_uri: cfg.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'online',
    prompt: 'select_account',
    state,
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
};

// @desc    Handle Google OAuth 2.0 callback
// @route   GET /api/auth/google/callback
// @access  Public
export const handleGoogleOAuthCallback = async (req, res) => {
  const cfg = getGoogleOAuthConfig(req);
  const failRedirect = (msg) =>
    res.redirect(`${cfg.clientOrigin}/login?oauthError=${encodeURIComponent(msg)}`);

  try {
    const { code, state, error: oauthErr } = req.query;
    if (oauthErr) {
      return failRedirect(
        oauthErr === 'access_denied' ? 'Google sign-in was cancelled.' : `Google sign-in failed: ${oauthErr}`
      );
    }
    if (!code || !state) {
      return failRedirect('Missing authorization code from Google.');
    }

    let decodedState;
    try {
      decodedState = jwt.verify(String(state), getJwtSecret());
    } catch {
      return failRedirect('Google sign-in session expired. Please try again.');
    }

    if (!cfg.configured) {
      return failRedirect('Google OAuth credentials are not configured on the server.');
    }

    // Exchange authorization code for tokens
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code: String(code),
        client_id: cfg.clientId,
        client_secret: cfg.clientSecret,
        redirect_uri: cfg.redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenJson = await tokenRes.json();
    if (!tokenRes.ok || (!tokenJson.id_token && !tokenJson.access_token)) {
      return failRedirect(tokenJson.error_description || 'Could not exchange Google authorization code.');
    }

    let googleProfile = null;
    if (tokenJson.id_token) {
      const infoRes = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokenJson.id_token)}`
      );
      if (infoRes.ok) {
        const info = await infoRes.json();
        if (info.aud === cfg.clientId && info.email && info.email_verified !== 'false' && info.email_verified !== false) {
          googleProfile = {
            googleId: info.sub,
            email: info.email,
            name: info.name || info.given_name || '',
          };
        }
      }
    }

    if (!googleProfile && tokenJson.access_token) {
      const userInfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (userInfoRes.ok) {
        const uInfo = await userInfoRes.json();
        if (uInfo.email && uInfo.email_verified !== false) {
          googleProfile = {
            googleId: uInfo.sub,
            email: uInfo.email,
            name: uInfo.name || uInfo.given_name || '',
          };
        }
      }
    }

    if (!googleProfile || !googleProfile.googleId || !googleProfile.email) {
      return failRedirect('Google account did not return a verified email address.');
    }

    const user = await findOrCreateGoogleUser(googleProfile);
    const exchangeCode = crypto.randomBytes(24).toString('hex');
    pendingOAuthExchanges.set(exchangeCode, {
      userId: user._id.toString(),
      expiresAt: Date.now() + 60_000,
    });

    // Clean up expired entries
    for (const [k, v] of pendingOAuthExchanges.entries()) {
      if (v.expiresAt < Date.now()) pendingOAuthExchanges.delete(k);
    }

    const returnTo = sanitizeReturnTo(decodedState.returnTo);
    res.redirect(
      `${cfg.clientOrigin}/login?oauthCode=${encodeURIComponent(exchangeCode)}&returnTo=${encodeURIComponent(returnTo)}`
    );
  } catch (error) {
    failRedirect(error.message || 'Google authentication failed.');
  }
};

// @desc    Exchange short-lived one-time Google OAuth code for app JWT + user
// @route   POST /api/auth/google/exchange
// @access  Public
export const exchangeGoogleOAuthCode = async (req, res, next) => {
  try {
    const { code } = req.body || {};
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ success: false, message: 'OAuth exchange code is required' });
    }

    const pending = pendingOAuthExchanges.get(code);
    pendingOAuthExchanges.delete(code);

    if (!pending || pending.expiresAt < Date.now()) {
      return res.status(401).json({ success: false, message: 'Google sign-in code expired. Please try again.' });
    }

    const user = await User.findById(pending.userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User account not found' });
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
