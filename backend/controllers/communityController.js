import CommunityThread from '../models/CommunityThread.js';
import User from '../models/User.js';
import { rewardUserActivity } from '../utils/gamificationHelper.js';

// @desc    Get all community threads
// @route   GET /api/community
// @access  Public
export const getThreads = async (req, res, next) => {
  try {
    const { category, search, sort } = req.query;
    const query = {};

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }

    let sortOption = { isPinned: -1, createdAt: -1 };
    if (sort === 'popular') sortOption = { views: -1 };

    let threads = await CommunityThread.find(query).sort(sortOption);

    if (sort === 'replies') {
      threads = threads.sort((a, b) => (b.replies?.length || 0) - (a.replies?.length || 0));
    }

    res.status(200).json({
      success: true,
      count: threads.length,
      data: threads,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get community stats & top contributors from MongoDB
// @route   GET /api/community/stats
// @access  Public
export const getCommunityStats = async (req, res, next) => {
  try {
    const [totalMembers, threads, topUsers] = await Promise.all([
      User.countDocuments({ status: { $ne: 'inactive' } }),
      CommunityThread.find({}).select('replies author'),
      User.find({ status: { $ne: 'inactive' } })
        .select('name avatar xp role')
        .sort({ xp: -1 })
        .limit(5),
    ]);

    const totalReplies = threads.reduce((sum, t) => sum + (t.replies?.length || 0), 0);
    const medals = ['🏆', '🥈', '🥉', '⭐', '✨'];

    const topContributors = topUsers.map((u, idx) => ({
      _id: u._id,
      name: u.name,
      avatar: u.avatar || '👤',
      points: u.xp || 0,
      badge: medals[idx] || '⭐',
    }));

    res.status(200).json({
      success: true,
      data: {
        totalMembers,
        totalDiscussions: threads.length,
        totalReplies,
        topContributors,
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
    const { title, content, category, authorAvatar } = req.body;

    if (!title || !content) {
      return res.status(400).json({ success: false, message: 'Title and content are required' });
    }

    const thread = await CommunityThread.create({
      title,
      content,
      category: category || 'General',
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
