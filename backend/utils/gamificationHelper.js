import User from '../models/User.js';
import { BadgeDefinition, RewardItem } from '../models/GamificationCatalog.js';

export const calculateLevel = (xp) => Math.max(1, Math.floor((xp || 0) / 250) + 1);
export const xpForNextLevel = (level) => level * 250;

export async function getBadgeCatalogFromDB() {
  const docs = await BadgeDefinition.find({}).sort({ order: 1 });
  return docs.map((d) => ({
    id: d.badgeId,
    name: d.name,
    description: d.description,
    icon: d.icon,
  }));
}

export async function getRewardsCatalogFromDB() {
  const docs = await RewardItem.find({}).sort({ order: 1 });
  return docs.map((r) => ({
    id: r.rewardId,
    name: r.name,
    description: r.description,
    cost: r.cost,
    icon: r.icon,
  }));
}

/**
 * Awards XP, updates daily activity counters, recalculates level, and unlocks eligible badges from MongoDB.
 */
export async function rewardUserActivity(
  userId,
  { xpDelta = 0, lessonsDelta = 0, quizzesDelta = 0, communityDelta = 0, unlockBadgeIds = [] } = {}
) {
  const [user, badgeCatalog] = await Promise.all([
    User.findById(userId),
    getBadgeCatalogFromDB(),
  ]);
  if (!user) return null;

  const today = new Date().toISOString().slice(0, 10);
  if (!user.dailyActivity || user.dailyActivity.date !== today) {
    user.dailyActivity = {
      date: today,
      lessonsCompleted: 0,
      quizzesPassed: 0,
      communityPosts: 0,
    };
  }

  user.dailyActivity.lessonsCompleted += lessonsDelta;
  user.dailyActivity.quizzesPassed += quizzesDelta;
  user.dailyActivity.communityPosts += communityDelta;

  user.xp = Math.max(0, (user.xp || 0) + xpDelta);
  user.level = calculateLevel(user.xp);

  const earnedIds = new Set((user.badges || []).map((b) => b.id));
  const candidates = new Set(unlockBadgeIds);

  if (lessonsDelta > 0) candidates.add('b1');
  if (user.dailyActivity.lessonsCompleted >= 2 || user.xp >= 500) candidates.add('b2');
  if ((user.streak || 0) >= 7) candidates.add('b3');
  if (communityDelta > 0) candidates.add('b5');

  for (const badgeId of candidates) {
    if (!earnedIds.has(badgeId)) {
      const def = badgeCatalog.find((b) => b.id === badgeId);
      if (def) {
        user.badges.push({ ...def, earnedAt: new Date() });
        earnedIds.add(badgeId);
      }
    }
  }

  await user.save();
  return user;
}
