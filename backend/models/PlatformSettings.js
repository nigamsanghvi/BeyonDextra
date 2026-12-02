import mongoose from 'mongoose';

const platformSettingsSchema = new mongoose.Schema(
  {
    key: { type: String, unique: true, default: 'global' },
    requireAdmin2FA: { type: Boolean, default: true },
    sessionTimeoutMinutes: { type: Number, default: 30 },
    emailNotifications: { type: Boolean, default: true },
    weeklyReports: { type: Boolean, default: true },
    allowPublicRegistration: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const PlatformSettings = mongoose.model('PlatformSettings', platformSettingsSchema);
export default PlatformSettings;
