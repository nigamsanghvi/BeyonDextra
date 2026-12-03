import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import CommunityThread from '../models/CommunityThread.js';
import {
  getBadgeCatalogFromDB,
  getRewardsCatalogFromDB,
  calculateLevel,
  xpForNextLevel,
} from '../utils/gamificationHelper.js';

// @desc    Get user profile + enrollments + certificates + stats
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const enrollments = await Enrollment.find({ user: user._id })
      .populate('course', 'title description thumbnail instructorName level category duration duration_hours modules')
      .sort({ updatedAt: -1 });

    let totalWatchSeconds = 0;
    const formattedEnrollments = [];
    const certificates = [];

    for (const enr of enrollments) {
      if (!enr.course) continue;
      const watchMap = enr.watchTimeSeconds ? Object.fromEntries(enr.watchTimeSeconds) : {};
      const courseWatch = Object.values(watchMap).reduce((sum, s) => sum + (Number(s) || 0), 0);
      totalWatchSeconds += courseWatch;

      const allLessons = (enr.course.modules || []).flatMap((m) => m.lessons || []);
      const nextLesson = allLessons.find((l) => !enr.completedLessons.includes(l._id.toString())) || allLessons[0];

      formattedEnrollments.push({
        _id: enr._id,
        courseId: enr.course._id,
        title: enr.course.title,
        thumbnail: enr.course.thumbnail,
        instructorName: enr.course.instructorName,
        category: enr.course.category,
        level: enr.course.level,
        duration: enr.course.duration,
        progress: enr.progress,
        completedLessonsCount: enr.completedLessons.length,
        totalLessonsCount: allLessons.length,
        nextLessonId: nextLesson?._id?.toString() || null,
        nextLessonTitle: nextLesson?.title || 'Start Course',
        lastAccessed: enr.updatedAt,
        completedAt: enr.completedAt,
      });

      if (enr.progress === 100 || enr.completedAt) {
        certificates.push({
          id: `CERT-${enr._id.toString().slice(-6).toUpperCase()}`,
          courseId: enr.course._id,
          title: `${enr.course.title} — Completion Certificate`,
          courseTitle: enr.course.title,
          recipientName: user.name,
          instructorName: enr.course.instructorName,
          issueDate: new Date(enr.completedAt || enr.updatedAt).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }),
          verified: true,
        });
      }
    }

    const higherRankUsers = await User.countDocuments({ xp: { $gt: user.xp || 0 } });
    const globalRank = higherRankUsers + 1;

    res.status(200).json({
      success: true,
      data: {
        ...user.toObject(),
        enrollments: formattedEnrollments,
        certificates,
        stats: {
          activeCourses: formattedEnrollments.length,
          coursesCompleted: certificates.length,
          hoursLearned: Math.round((totalWatchSeconds / 3600) * 10) / 10,
          totalWatchSeconds,
          badgesEarned: (user.badges || []).length,
          streak: user.streak || 1,
          globalRank,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get user's enrolled courses for Dashboard
// @route   GET /api/users/enrollments
// @access  Private
export const getUserEnrollments = async (req, res, next) => {
  try {
    const enrollments = await Enrollment.find({ user: req.user._id })
      .populate('course', 'title description thumbnail instructorName level category duration modules')
      .sort({ updatedAt: -1 });

    const data = enrollments
      .filter((e) => e.course)
      .map((enr) => {
        const allLessons = (enr.course.modules || []).flatMap((m) => m.lessons || []);
        const nextLesson = allLessons.find((l) => !enr.completedLessons.includes(l._id.toString())) || allLessons[0];
        const watchMap = enr.watchTimeSeconds ? Object.fromEntries(enr.watchTimeSeconds) : {};
        const totalWatchSeconds = Object.values(watchMap).reduce((sum, s) => sum + (Number(s) || 0), 0);

        return {
          _id: enr._id,
          courseId: enr.course._id,
          title: enr.course.title,
          thumbnail: enr.course.thumbnail,
          instructorName: enr.course.instructorName,
          category: enr.course.category,
          level: enr.course.level,
          progress: enr.progress,
          completedLessonsCount: enr.completedLessons.length,
          totalLessonsCount: allLessons.length,
          nextLessonId: nextLesson?._id?.toString() || null,
          nextLessonTitle: nextLesson?.title || 'Course Overview',
          totalWatchSeconds,
          updatedAt: enr.updatedAt,
          completedAt: enr.completedAt,
        };
      });

    res.status(200).json({ success: true, count: data.length, data });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user profile details
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (req.body.name !== undefined) user.name = req.body.name;
    if (req.body.avatar !== undefined) user.avatar = req.body.avatar;
    if (req.body.bio !== undefined) user.bio = req.body.bio;
    if (req.body.phone !== undefined) user.phone = req.body.phone;
    if (req.body.location !== undefined) user.location = req.body.location;
    if (req.body.twoFactorEnabled !== undefined) user.twoFactorEnabled = Boolean(req.body.twoFactorEnabled);
    if (req.body.notificationsEnabled !== undefined) user.notificationsEnabled = Boolean(req.body.notificationsEnabled);
    if (Array.isArray(req.body.careerInterests)) {
      user.careerInterests = req.body.careerInterests.map((s) => String(s).trim()).filter(Boolean);
    }
    if (req.body.skillLevel !== undefined && ['beginner', 'intermediate', 'advanced'].includes(req.body.skillLevel)) {
      user.skillLevel = req.body.skillLevel;
    }
    if (req.body.leaderboardOptOut !== undefined) {
      user.leaderboardOptOut = Boolean(req.body.leaderboardOptOut);
    }

    if (req.body.password) {
      user.password = req.body.password;
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        avatar: updatedUser.avatar,
        bio: updatedUser.bio,
        phone: updatedUser.phone,
        location: updatedUser.location,
        xp: updatedUser.xp,
        level: updatedUser.level,
        streak: updatedUser.streak,
        badges: updatedUser.badges,
        careerInterests: updatedUser.careerInterests || [],
        skillLevel: updatedUser.skillLevel || 'beginner',
        leaderboardOptOut: Boolean(updatedUser.leaderboardOptOut),
        twoFactorEnabled: updatedUser.twoFactorEnabled,
        notificationsEnabled: updatedUser.notificationsEnabled,
        accessibilitySettings: updatedUser.accessibilitySettings,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update user accessibility settings
// @route   PATCH /api/users/accessibility
// @access  Private
export const updateAccessibilitySettings = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    user.accessibilitySettings = {
      ...(user.accessibilitySettings.toObject?.() || user.accessibilitySettings),
      ...req.body,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: 'Accessibility settings saved',
      data: user.accessibilitySettings,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get leaderboard
// @route   GET /api/users/leaderboard
// @access  Public
export const getLeaderboard = async (req, res, next) => {
  try {
    const limit = Math.min(50, parseInt(req.query.limit || '20', 10));
    const users = await User.find({
      status: { $ne: 'inactive' },
      leaderboardOptOut: { $ne: true },
    })
      .select('name avatar xp level badges streak role')
      .sort({ xp: -1, streak: -1, name: 1 })
      .limit(limit);

    const leaderboard = users.map((u, index) => ({
      rank: index + 1,
      _id: u._id,
      name: u.name,
      role: u.role,
      avatar: u.avatar || u.name.substring(0, 2).toUpperCase(),
      xp: u.xp || 0,
      level: u.level || calculateLevel(u.xp || 0),
      streak: u.streak || 1,
      badgesCount: (u.badges || []).length,
    }));

    res.status(200).json({
      success: true,
      count: leaderboard.length,
      data: leaderboard,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get full gamification state for current user from MongoDB
// @route   GET /api/users/gamification
// @access  Private
export const getGamificationData = async (req, res, next) => {
  try {
    const [user, badgeCatalog, rewardsCatalog, enrollments] = await Promise.all([
      User.findById(req.user._id),
      getBadgeCatalogFromDB(),
      getRewardsCatalogFromDB(),
      Enrollment.find({ user: req.user._id }),
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const completedLessonsTotal = enrollments.reduce((sum, e) => sum + (e.completedLessons?.length || 0), 0);
    const completedCoursesTotal = enrollments.filter((e) => e.progress === 100 || e.completedAt).length;
    const passedQuizzesTotal = enrollments.reduce(
      (sum, e) => sum + (e.quizAttempts || []).filter((a) => a.passed).length,
      0
    );
    const communityPostsCount = await CommunityThread.countDocuments({
      $or: [{ author: user._id }, { 'replies.author': user._id }],
    });

    const today = new Date().toISOString().slice(0, 10);
    const daily =
      user.dailyActivity && user.dailyActivity.date === today
        ? user.dailyActivity
        : { lessonsCompleted: 0, quizzesPassed: 0, communityPosts: 0 };

    const level = calculateLevel(user.xp || 0);
    const xpToNextLevel = xpForNextLevel(level);
    const higherRankUsers = await User.countDocuments({ xp: { $gt: user.xp || 0 } });
    const globalRank = higherRankUsers + 1;

    const earnedMap = new Map((user.badges || []).map((b) => [b.id, b]));
    const badges = badgeCatalog.map((def) => {
      const earned = earnedMap.get(def.id);
      let progress = earned ? 100 : 0;
      if (!earned) {
        if (def.id === 'b1') progress = Math.min(100, completedLessonsTotal * 100);
        if (def.id === 'b2') progress = Math.min(100, Math.round(((user.xp || 0) / 500) * 100));
        if (def.id === 'b3') progress = Math.min(100, Math.round(((user.streak || 1) / 7) * 100));
        if (def.id === 'b4') progress = Math.min(100, completedCoursesTotal * 100);
        if (def.id === 'b5') progress = Math.min(100, communityPostsCount * 100);
        if (def.id === 'b6') progress = Math.min(100, passedQuizzesTotal * 50);
      }
      return {
        ...def,
        earned: Boolean(earned),
        earnedAt: earned?.earnedAt || null,
        progress,
      };
    });

    const dailyChallenges = [
      { id: 'dc1', title: 'Complete 2 lessons today', xp: 50, current: daily.lessonsCompleted, target: 2, completed: daily.lessonsCompleted >= 2 },
      { id: 'dc2', title: 'Pass a lesson quiz', xp: 75, current: daily.quizzesPassed, target: 1, completed: daily.quizzesPassed >= 1 },
      { id: 'dc3', title: 'Post or reply in Community', xp: 30, current: daily.communityPosts, target: 1, completed: daily.communityPosts >= 1 },
      { id: 'dc4', title: 'Reach 500+ total XP', xp: 100, current: Math.min(500, user.xp || 0), target: 500, completed: (user.xp || 0) >= 500 },
    ];

    const redeemedSet = new Set((user.redeemedRewards || []).map((r) => r.rewardId));
    const rewards = rewardsCatalog.map((r) => ({
      ...r,
      redeemed: redeemedSet.has(r.id),
    }));

    res.status(200).json({
      success: true,
      data: {
        stats: {
          level,
          xp: user.xp || 0,
          xpToNextLevel,
          streak: user.streak || 1,
          totalBadges: (user.badges || []).length,
          rank: globalRank,
        },
        badges,
        dailyChallenges,
        rewards,
        redeemedRewards: user.redeemedRewards || [],
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Redeem a reward from Rewards Shop using XP
// @route   POST /api/users/rewards/redeem
// @access  Private
export const redeemReward = async (req, res, next) => {
  try {
    const { rewardId } = req.body;
    const rewardsCatalog = await getRewardsCatalogFromDB();
    const reward = rewardsCatalog.find((r) => r.id === rewardId);
    if (!reward) {
      return res.status(404).json({ success: false, message: 'Reward not found' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if ((user.redeemedRewards || []).some((r) => r.rewardId === rewardId)) {
      return res.status(400).json({ success: false, message: 'You have already redeemed this reward' });
    }

    if ((user.xp || 0) < reward.cost) {
      return res.status(400).json({ success: false, message: `Insufficient XP. You need ${reward.cost} XP.` });
    }

    user.xp -= reward.cost;
    user.level = calculateLevel(user.xp);
    user.redeemedRewards.push({
      rewardId: reward.id,
      name: reward.name,
      cost: reward.cost,
      redeemedAt: new Date(),
    });
    await user.save();

    res.status(200).json({
      success: true,
      message: `Successfully redeemed "${reward.name}"!`,
      data: {
        xp: user.xp,
        level: user.level,
        redeemedRewards: user.redeemedRewards,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get personalized dashboard insights, quiz history, skill progress, and course recommendations
// @route   GET /api/users/dashboard-insights
// @access  Private
export const getDashboardInsights = async (req, res, next) => {
  try {
    const [user, enrollments, allCourses] = await Promise.all([
      User.findById(req.user._id),
      Enrollment.find({ user: req.user._id })
        .populate('course', 'title description thumbnail instructorName category level duration skillTags modules')
        .sort({ lastAccessedAt: -1, updatedAt: -1 }),
      Course.find({ isPublished: { $ne: false } }).select('title description thumbnail instructorName category level duration rating enrolledCount skillTags modules'),
    ]);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const enrolledCourseIds = new Set();
    const preferredCategories = new Set((user.careerInterests || []).map((c) => c.toLowerCase()));
    const completedCategories = new Set();
    let completedLessonsTotal = 0;
    let totalEnrolledLessons = 0;

    const recentlyAccessed = [];
    const quizHistory = [];
    const skillStatsMap = new Map();

    for (const enr of enrollments) {
      if (!enr.course) continue;
      enrolledCourseIds.add(enr.course._id.toString());
      const allLessons = (enr.course.modules || []).flatMap((m) => m.lessons || []);
      const completedCount = (enr.completedLessons || []).length;
      completedLessonsTotal += completedCount;
      totalEnrolledLessons += allLessons.length;

      const cat = enr.course.category || 'General';
      if (cat) {
        preferredCategories.add(cat.toLowerCase());
        if (enr.progress === 100 || enr.completedAt) {
          completedCategories.add(cat.toLowerCase());
        }
        const entry = skillStatsMap.get(cat) || { category: cat, enrolled: 0, completedLessons: 0, totalLessons: 0 };
        entry.enrolled += 1;
        entry.completedLessons += completedCount;
        entry.totalLessons += allLessons.length;
        skillStatsMap.set(cat, entry);
      }

      const lastId = enr.lastAccessedLessonId || enr.completedLessons?.[enr.completedLessons.length - 1] || allLessons[0]?._id?.toString();
      const targetLesson = allLessons.find((l) => l._id.toString() === lastId) || allLessons[0];
      if (targetLesson) {
        recentlyAccessed.push({
          courseId: enr.course._id,
          courseTitle: enr.course.title,
          lessonId: targetLesson._id.toString(),
          lessonTitle: targetLesson.title,
          progress: enr.progress || 0,
          accessedAt: enr.lastAccessedAt || enr.updatedAt,
        });
      }

      for (const att of enr.quizAttempts || []) {
        const qLesson = allLessons.find((l) => l._id.toString() === att.lessonId);
        const pct = att.maxScore > 0 ? Math.round((att.score / att.maxScore) * 100) : 0;
        quizHistory.push({
          id: att._id.toString(),
          courseId: enr.course._id,
          courseTitle: enr.course.title,
          lessonId: att.lessonId,
          lessonTitle: qLesson?.title || 'Lesson Quiz',
          score: att.score,
          maxScore: att.maxScore,
          percentage: pct,
          passed: att.passed,
          completedAt: att.completedAt,
        });
      }
    }

    quizHistory.sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime());

    const levelRank = { beginner: 1, intermediate: 2, advanced: 3 };
    const userSkillLevel = user.skillLevel || (user.xp >= 1500 ? 'intermediate' : 'beginner');
    const userInterests = (user.careerInterests || []).map((i) => i.toLowerCase());

    const recommendations = allCourses
      .filter((c) => !enrolledCourseIds.has(c._id.toString()))
      .map((c) => {
        let score = 0;
        const reasons = [];
        const hay = `${c.title} ${c.category} ${c.description} ${(c.skillTags || []).join(' ')}`.toLowerCase();

        for (const interest of userInterests) {
          if (hay.includes(interest)) {
            score += 5;
            reasons.push(`Matches your career interest in ${interest}`);
          }
        }
        if (preferredCategories.has((c.category || '').toLowerCase())) {
          score += 3;
          reasons.push(`Related to your ${c.category} courses`);
        }
        if (c.level === userSkillLevel || (completedCategories.has((c.category || '').toLowerCase()) && levelRank[c.level] >= 2)) {
          score += 2;
          reasons.push(`Matches your ${c.level} skill progression`);
        }
        score += (c.rating || 4.5) * 0.2;

        return {
          _id: c._id,
          title: c.title,
          description: c.description,
          thumbnail: c.thumbnail,
          instructorName: c.instructorName,
          category: c.category,
          level: c.level,
          duration: c.duration,
          rating: c.rating,
          lessonsCount: (c.modules || []).reduce((acc, m) => acc + (m.lessons?.length || 0), 0),
          reason: reasons[0] || `Recommended ${c.level} course in ${c.category}`,
          score,
        };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);

    const skillProgress = Array.from(skillStatsMap.values()).map((s) => ({
      ...s,
      masteryPercent: s.totalLessons > 0 ? Math.round((s.completedLessons / s.totalLessons) * 100) : 0,
    }));

    res.status(200).json({
      success: true,
      data: {
        recentlyAccessed: recentlyAccessed.slice(0, 5),
        quizHistory: quizHistory.slice(0, 12),
        recommendations,
        skillProgress,
        completedLessonsTotal,
        pendingLessonsTotal: Math.max(0, totalEnrolledLessons - completedLessonsTotal),
        careerInterests: user.careerInterests || [],
        skillLevel: userSkillLevel,
        leaderboardOptOut: Boolean(user.leaderboardOptOut),
      },
    });
  } catch (error) {
    next(error);
  }
};
