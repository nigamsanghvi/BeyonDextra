import CommunityThread from '../models/CommunityThread.js';
import Course from '../models/Course.js';
import User from '../models/User.js';
import { rewardUserActivity } from '../utils/gamificationHelper.js';

// @desc    Get all community threads with category, course, search, sort & pagination
// @route   GET /api/community
// @access  Public
export const getThreads = async (req, res, next) => {
  try {
    const { category, search, sort, courseId, includeHidden, page = 1, limit = 10 } = req.query;
    const query = {};

    if (includeHidden !== 'true') {
      query.isHidden = { $ne: true };
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (courseId && courseId !== 'all') {
      query.courseId = courseId;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { courseTitle: { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption = { isPinned: -1, createdAt: -1 };
    if (sort === 'popular') sortOption = { isPinned: -1, views: -1 };

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    let allMatching = await CommunityThread.find(query).sort(sortOption);

    if (sort === 'replies') {
      allMatching = allMatching.sort((a, b) => (b.replies?.length || 0) - (a.replies?.length || 0));
    }

    const total = allMatching.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const start = (pageNum - 1) * limitNum;
    const threads = allMatching.slice(start, start + limitNum);

    res.status(200).json({
      success: true,
      count: threads.length,
      total,
      page: pageNum,
      totalPages,
      data: threads,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get real community stats & top contributors from MongoDB
// @route   GET /api/community/stats
// @access  Public
export const getCommunityStats = async (req, res, next) => {
  try {
    const [totalMembers, threads, activeUsers] = await Promise.all([
      User.countDocuments({ status: { $ne: 'inactive' } }),
      CommunityThread.find({}).select('author authorName replies likes isSolved'),
      User.find({ status: { $ne: 'inactive' } }).select('name avatar xp level role'),
    ]);

    const totalReplies = threads.reduce((sum, t) => sum + (t.replies?.length || 0), 0);
    const solvedThreads = threads.filter((t) => t.isSolved).length;
    const totalLikes = threads.reduce((sum, t) => sum + (t.likes?.length || 0), 0);

    // Compute real per-user community contributions from threads, replies, and likes
    const contribMap = new Map();
    for (const u of activeUsers) {
      contribMap.set(u._id.toString(), {
        _id: u._id,
        name: u.name,
        avatar: u.avatar || '👤',
        xp: u.xp || 0,
        level: u.level || 1,
        threadsCount: 0,
        repliesCount: 0,
        likesReceived: 0,
      });
    }

    for (const t of threads) {
      const authorId = t.author?.toString();
      if (authorId && contribMap.has(authorId)) {
        const entry = contribMap.get(authorId);
        entry.threadsCount += 1;
        entry.likesReceived += (t.likes?.length || 0);
      }
      for (const r of t.replies || []) {
        const replyAuthorId = r.author?.toString();
        if (replyAuthorId && contribMap.has(replyAuthorId)) {
          contribMap.get(replyAuthorId).repliesCount += 1;
        }
      }
    }

    const medals = ['🏆', '🥈', '🥉', '⭐', '✨'];
    const sortedContributors = Array.from(contribMap.values())
      .map((c) => {
        const communityScore = c.threadsCount * 15 + c.repliesCount * 10 + c.likesReceived * 5;
        return {
          ...c,
          points: communityScore,
        };
      })
      .sort((a, b) => b.points - a.points || b.xp - a.xp || a.name.localeCompare(b.name))
      .slice(0, 5)
      .map((c, idx) => ({
        ...c,
        badge: medals[idx] || '⭐',
      }));

    res.status(200).json({
      success: true,
      data: {
        totalMembers,
        totalDiscussions: threads.length,
        totalReplies,
        solvedThreads,
        totalLikes,
        topContributors: sortedContributors,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single thread by ID
// @route   GET /api/community/:id
// @access  Public
export const getThreadById = async (req, res, next) => {
  try {
    const thread = await CommunityThread.findById(req.params.id);

    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    thread.views += 1;
    await thread.save();

    res.status(200).json({
      success: true,
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new community thread
// @route   POST /api/community
// @access  Private
export const createThread = async (req, res, next) => {
  try {
    const { title, content, category, authorAvatar, courseId } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required' });
    }

    let resolvedCourseId = null;
    let resolvedCourseTitle = '';
    if (courseId) {
      const courseDoc = await Course.findById(courseId).select('title');
      if (courseDoc) {
        resolvedCourseId = courseDoc._id;
        resolvedCourseTitle = courseDoc.title;
      }
    }

    const thread = await CommunityThread.create({
      title,
      content,
      category: category || 'General',
      courseId: resolvedCourseId,
      courseTitle: resolvedCourseTitle,
      author: req.user._id,
      authorName: req.user.name,
      authorAvatar: authorAvatar || req.user.avatar || '👨‍🦯',
    });

    await rewardUserActivity(req.user._id, {
      xpDelta: 15,
      communityDelta: 1,
    });

    res.status(201).json({
      success: true,
      message: 'Thread posted successfully (+15 XP!)',
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Add a reply to a thread
// @route   POST /api/community/:id/reply
// @access  Private
export const addReply = async (req, res, next) => {
  try {
    const { content } = req.body;

    if (!content) {
      return res.status(400).json({ success: false, message: 'Reply content cannot be empty' });
    }

    const thread = await CommunityThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    const newReply = {
      author: req.user._id,
      authorName: req.user.name,
      authorAvatar: req.user.avatar || '👤',
      content,
      createdAt: new Date(),
    };

    thread.replies.push(newReply);
    await thread.save();

    await rewardUserActivity(req.user._id, {
      xpDelta: 10,
      communityDelta: 1,
    });

    res.status(201).json({
      success: true,
      message: 'Reply added successfully (+10 XP!)',
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle like on a thread
// @route   POST /api/community/:id/like
// @access  Private
export const toggleLikeThread = async (req, res, next) => {
  try {
    const thread = await CommunityThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    const userIdStr = req.user._id.toString();
    const existingIdx = (thread.likes || []).findIndex((id) => id.toString() === userIdStr);

    if (existingIdx >= 0) {
      thread.likes.splice(existingIdx, 1);
    } else {
      thread.likes.push(req.user._id);
    }

    await thread.save();

    res.status(200).json({
      success: true,
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle solved status on a thread
// @route   PATCH /api/community/:id/solve
// @access  Private (Author / Admin)
export const toggleSolveThread = async (req, res, next) => {
  try {
    const thread = await CommunityThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    if (thread.author?.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only the thread author or admin can mark this solved' });
    }

    thread.isSolved = !thread.isSolved;
    await thread.save();

    res.status(200).json({
      success: true,
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a thread
// @route   PUT /api/community/:id
// @access  Private
export const updateThread = async (req, res, next) => {
  try {
    let thread = await CommunityThread.findById(req.params.id);

    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    if (thread.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this thread' });
    }

    const { title, content, category, isPinned, isSolved } = req.body;
    if (title !== undefined) thread.title = title;
    if (content !== undefined) thread.content = content;
    if (category !== undefined) thread.category = category;
    if (isSolved !== undefined) thread.isSolved = isSolved;
    if (isPinned !== undefined && req.user.role === 'admin') thread.isPinned = isPinned;

    await thread.save();

    res.status(200).json({
      success: true,
      message: 'Thread updated successfully',
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a thread
// @route   DELETE /api/community/:id
// @access  Private
export const deleteThread = async (req, res, next) => {
  try {
    const thread = await CommunityThread.findById(req.params.id);

    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    if (thread.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this thread' });
    }

    await thread.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Thread deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Report inappropriate thread content
// @route   POST /api/community/:id/report
// @access  Private
export const reportThread = async (req, res, next) => {
  try {
    const { reason } = req.body;
    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'Please provide a reason for reporting.' });
    }

    const thread = await CommunityThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    const alreadyReported = (thread.reports || []).some(
      (r) => r.reporter && r.reporter.toString() === req.user._id.toString()
    );
    if (alreadyReported) {
      return res.status(400).json({ success: false, message: 'You have already reported this post.' });
    }

    thread.reports.push({
      reporter: req.user._id,
      reporterName: req.user.name,
      reason: String(reason).trim(),
      createdAt: new Date(),
    });
    await thread.save();

    res.status(200).json({
      success: true,
      message: 'Content reported for moderator review.',
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get reported or hidden threads for Admin/Instructor moderation
// @route   GET /api/community/moderation/reported
// @access  Private (Admin / Instructor)
export const getReportedThreads = async (req, res, next) => {
  try {
    const threads = await CommunityThread.find({
      $or: [{ 'reports.0': { $exists: true } }, { isHidden: true }],
    }).sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: threads.length,
      data: threads,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Moderate a community thread (hide, unhide, dismiss_reports, pin, unpin)
// @route   PATCH /api/community/:id/moderate
// @access  Private (Admin / Instructor)
export const moderateThread = async (req, res, next) => {
  try {
    const { action } = req.body;
    const thread = await CommunityThread.findById(req.params.id);
    if (!thread) {
      return res.status(404).json({ success: false, message: 'Thread not found' });
    }

    if (action === 'hide') thread.isHidden = true;
    else if (action === 'unhide') thread.isHidden = false;
    else if (action === 'dismiss_reports') thread.reports = [];
    else if (action === 'pin') thread.isPinned = true;
    else if (action === 'unpin') thread.isPinned = false;
    else {
      return res.status(400).json({ success: false, message: 'Invalid moderation action' });
    }

    await thread.save();
    res.status(200).json({
      success: true,
      message: `Moderation action (${action}) applied`,
      data: thread,
    });
  } catch (error) {
    next(error);
  }
};
