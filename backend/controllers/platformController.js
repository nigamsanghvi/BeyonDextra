import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import CommunityThread from '../models/CommunityThread.js';
import Event from '../models/Event.js';
import SupportTicket from '../models/SupportTicket.js';
import Language from '../models/Language.js';
import Playlist from '../models/Playlist.js';
import Testimonial from '../models/Testimonial.js';
import SiteContent from '../models/SiteContent.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';
import { rewardUserActivity } from '../utils/gamificationHelper.js';
import {
  fetchLiveYouTubeCourses,
  fetchYouTubeAutocomplete,
  fetchYouTubeVideoDetails,
  formatCourseTotalDuration,
} from '../utils/youtubeFetcher.js';
import { generateVideoLearningQuiz } from '../utils/youtubeQuizGenerator.js';
import { buildOfflineStudyPack } from '../utils/studyPackBuilder.js';

const getOptionalUserId = async (req) => {
  try {
    const auth = req.headers.authorization;
    if (!auth || !auth.startsWith('Bearer ')) return null;
    const token = auth.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'beyondextra_super_secure_jwt_secret_key_2026');
    const u = await User.findById(decoded.id).select('_id');
    return u?._id || null;
  } catch {
    return null;
  }
};

// @desc    Get real public platform stats from MongoDB
// @route   GET /api/platform/stats
// @access  Public
export const getPlatformStats = async (req, res, next) => {
  try {
    const [usersCount, courses, enrollments, threadsCount] = await Promise.all([
      User.countDocuments({ status: { $ne: 'inactive' } }),
      Course.find({ isPublished: true }).select('modules.lessons._id'),
      Enrollment.find({}).select('progress'),
      CommunityThread.countDocuments({}),
    ]);

    const totalLessons = courses.reduce(
      (sum, c) => sum + (c.modules || []).reduce((mSum, m) => mSum + (m.lessons?.length || 0), 0),
      0
    );

    const avgCompletion =
      enrollments.length > 0
        ? Math.round(enrollments.reduce((s, e) => s + (e.progress || 0), 0) / enrollments.length)
        : 0;

    res.status(200).json({
      success: true,
      data: {
        totalUsers: usersCount,
        totalCourses: courses.length,
        totalLessons,
        totalEnrollments: enrollments.length,
        totalDiscussions: threadsCount,
        completionRate: avgCompletion,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get supported languages from MongoDB
// @route   GET /api/platform/languages
// @access  Public
export const getLanguages = async (req, res, next) => {
  try {
    const languages = await Language.find({ is_active: true }).sort({ code: 1 });
    res.status(200).json({ success: true, data: languages });
  } catch (error) {
    next(error);
  }
};

// @desc    Get testimonials from MongoDB
// @route   GET /api/platform/testimonials
// @access  Public
export const getTestimonials = async (req, res, next) => {
  try {
    const testimonials = await Testimonial.find({}).sort({ order: 1 });
    res.status(200).json({ success: true, count: testimonials.length, data: testimonials });
  } catch (error) {
    next(error);
  }
};

// @desc    Get structured site content by key from MongoDB
// @route   GET /api/platform/content/:key
// @access  Public
export const getSiteContentByKey = async (req, res, next) => {
  try {
    const doc = await SiteContent.findOne({ key: req.params.key });
    if (!doc) {
      return res.status(404).json({ success: false, message: `Content not found for key ${req.params.key}` });
    }
    res.status(200).json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

// @desc    Get knowledge articles from MongoDB
// @route   GET /api/platform/knowledge
// @access  Public
export const getKnowledgeArticles = async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim();
    const filter = q
      ? {
          $or: [
            { title: { $regex: q, $options: 'i' } },
            { summary: { $regex: q, $options: 'i' } },
            { content: { $regex: q, $options: 'i' } },
            { tags: { $regex: q, $options: 'i' } },
          ],
        }
      : {};
    const articles = await KnowledgeArticle.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, count: articles.length, data: articles });
  } catch (error) {
    next(error);
  }
};

// @desc    Get upcoming inclusive workshops & events from MongoDB
// @route   GET /api/platform/events
// @access  Public
export const getEvents = async (req, res, next) => {
  try {
    const events = await Event.find({}).sort({ scheduledAt: 1 });
    res.status(200).json({ success: true, count: events.length, data: events });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle RSVP for an event
// @route   POST /api/platform/events/:id/rsvp
// @access  Private
export const toggleEventRsvp = async (req, res, next) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: 'Event not found' });
    }

    const userIdStr = req.user._id.toString();
    const idx = event.attendees.findIndex((a) => a.toString() === userIdStr);
    let rsvped = false;

    if (idx >= 0) {
      event.attendees.splice(idx, 1);
    } else {
      event.attendees.push(req.user._id);
      rsvped = true;
    }

    await event.save();
    res.status(200).json({ success: true, rsvped, data: event });
  } catch (error) {
    next(error);
  }
};

// @desc    Search real YouTube courses/playlists live, cache in MongoDB, and return dynamic suggestions
// @route   GET /api/platform/youtube/search
// @access  Public
export const searchYoutubePlaylists = async (req, res, next) => {
  try {
    const query = (req.query.q || '').toString().trim();
    const maxResults = Math.min(12, parseInt(req.query.maxResults || '8', 10));
    const userId = await getOptionalUserId(req);

    // Record search query for personalized suggestions
    if (userId && query) {
      User.findById(userId)
        .then((u) => {
          if (!u) return;
          const updated = [query, ...(u.recentSearches || []).filter((s) => s.toLowerCase() !== query.toLowerCase())].slice(0, 8);
          u.recentSearches = updated;
          return u.save();
        })
        .catch(() => {});
    }

    let playlists = [];

    // 1. Official YouTube Data API if configured
    if (process.env.YOUTUBE_API_KEY && query) {
      try {
        const ytUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=playlist&maxResults=${maxResults}&q=${encodeURIComponent(query)}&key=${process.env.YOUTUBE_API_KEY}`;
        const ytRes = await fetch(ytUrl);
        if (ytRes.ok) {
          const ytData = await ytRes.json();
          if (Array.isArray(ytData.items) && ytData.items.length > 0) {
            playlists = await Promise.all(
              ytData.items.map(async (item) => {
                const plId = item.id.playlistId;
                const itemsRes = await fetch(
                  `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=8&playlistId=${plId}&key=${process.env.YOUTUBE_API_KEY}`
                );
                const itemsJson = itemsRes.ok ? await itemsRes.json() : { items: [] };
                const videos = (itemsJson.items || [])
                  .map((v, idx) => ({
                    videoId: v.snippet?.resourceId?.videoId || '',
                    title: v.snippet?.title || 'Lesson Video',
                    description: v.snippet?.description || '',
                    thumbnail: v.snippet?.thumbnails?.medium?.url || item.snippet?.thumbnails?.medium?.url,
                    position: idx + 1,
                    channelTitle: v.snippet?.channelTitle || item.snippet?.channelTitle,
                  }))
                  .filter((v) => v.videoId);

                return {
                  playlistId: plId,
                  tags: query.toLowerCase().split(/\s+/).filter(Boolean),
                  title: item.snippet?.title,
                  description: item.snippet?.description,
                  thumbnail: item.snippet?.thumbnails?.high?.url || item.snippet?.thumbnails?.medium?.url,
                  channelTitle: item.snippet?.channelTitle,
                  videoCount: videos.length,
                  videos,
                };
              })
            );
          }
        }
      } catch {
        // Fall through to live public YouTube fetcher
      }
    }

    // 2. Live YouTube search without requiring API key
    if (playlists.length === 0 && query) {
      playlists = await fetchLiveYouTubeCourses(query, maxResults);
      // Cache newly fetched YouTube courses in MongoDB Playlist collection
      for (const pl of playlists) {
        if (pl.playlistId && pl.videos?.length > 0) {
          Playlist.findOneAndUpdate(
            { playlistId: pl.playlistId },
            { $set: pl },
            { upsert: true, new: true }
          ).catch(() => {});
        }
      }
    }

    // 3. Fallback to MongoDB Playlist collection if no query or offline
    if (playlists.length === 0) {
      const allPlaylists = await Playlist.find({}).sort({ updatedAt: -1 });
      const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
      let matched = allPlaylists;
      if (terms.length > 0) {
        const scored = allPlaylists
          .map((pl) => {
            const hay = `${pl.title} ${pl.description} ${(pl.tags || []).join(' ')} ${(pl.videos || []).map((v) => v.title).join(' ')}`.toLowerCase();
            const score = terms.reduce((s, t) => s + (hay.includes(t) ? 1 : 0), 0);
            return { pl, score };
          })
          .filter((x) => x.score > 0);
        if (scored.length > 0) {
          scored.sort((a, b) => b.score - a.score);
          matched = scored.map((x) => x.pl);
        }
      }
      playlists = matched.slice(0, maxResults);
    }

    // 4. Generate dynamic related suggestions from YouTube autocomplete
    let suggestions = [];
    if (query) {
      const ac = await fetchYouTubeAutocomplete(`${query} course`);
      suggestions = ac.filter((s) => s.toLowerCase() !== query.toLowerCase()).slice(0, 6);
    }

    res.status(200).json({
      success: true,
      data: playlists,
      suggestions,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get dynamic personalized course & topic suggestions from MongoDB + live YouTube
// @route   GET /api/platform/youtube/suggestions
// @access  Public
export const getYoutubeSuggestions = async (req, res, next) => {
  try {
    const q = (req.query.q || '').toString().trim();
    const userId = await getOptionalUserId(req);

    const [courses, playlists] = await Promise.all([
      Course.find({}).select('title category level'),
      Playlist.find({}).select('title tags').sort({ updatedAt: -1 }).limit(12),
    ]);

    const suggestionSet = new Set();

    // 1. If user typed/searched something, fetch live YouTube autocomplete suggestions
    if (q) {
      const ac = await fetchYouTubeAutocomplete(`${q} tutorial`);
      ac.forEach((s) => suggestionSet.add(s));
    }

    // 2. Personalize from user's recent searches, watched YouTube videos, & enrolled courses in MongoDB
    let recommendedCourses = [];
    if (userId) {
      const [user, enrollments] = await Promise.all([
        User.findById(userId).select('recentSearches watchedYouTubeVideos'),
        Enrollment.find({ user: userId }).populate('course', 'category title'),
      ]);

      const enrolledCats = new Set();
      enrollments.forEach((e) => {
        if (e.course?.category) enrolledCats.add(e.course.category);
      });

      const userTopics = [
        ...(user?.recentSearches || []),
        ...(user?.watchedYouTubeVideos || []).map((v) => v.topic || v.title).filter(Boolean),
        ...Array.from(enrolledCats),
      ].slice(0, 4);

      for (const topic of userTopics) {
        const ac = await fetchYouTubeAutocomplete(`${topic} course`);
        ac.slice(0, 2).forEach((s) => suggestionSet.add(s));
      }

      // Recommend platform courses matching user's interests that they haven't enrolled in yet
      const enrolledIds = new Set(enrollments.map((e) => e.course?._id?.toString()).filter(Boolean));
      recommendedCourses = courses
        .filter((c) => !enrolledIds.has(c._id.toString()))
        .slice(0, 3);
    }

    // 3. Fill remaining suggestions from live MongoDB course categories & playlist tags
    if (suggestionSet.size < 6) {
      courses.forEach((c) => suggestionSet.add(`${c.category} Full Course`));
      playlists.forEach((p) => {
        if (p.tags?.length) {
          suggestionSet.add(`${p.tags.slice(0, 2).join(' ')} tutorial`);
        }
      });
    }

    res.status(200).json({
      success: true,
      data: {
        topicSuggestions: Array.from(suggestionSet).slice(0, 8),
        recommendedCourses,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Generate contextual multi-question quiz for a YouTube video or chapter
// @route   POST /api/platform/youtube/quiz
// @access  Public
export const generateYoutubeQuiz = async (req, res, next) => {
  try {
    const {
      videoId = '',
      videoTitle = 'Lesson Video',
      videoDescription = '',
      chapterTitle = '',
      startSeconds = 0,
      endSeconds = 0,
      count = 5,
    } = req.body || {};

    const questions = await generateVideoLearningQuiz({
      videoId,
      videoTitle,
      videoDescription,
      chapterTitle,
      startSeconds: Number(startSeconds) || 0,
      endSeconds: Number(endSeconds) || 0,
      count: Math.min(8, Math.max(3, Number(count) || 5)),
    });

    res.status(200).json({ success: true, data: questions });
  } catch (error) {
    next(error);
  }
};

// @desc    Award XP & save watched YouTube video in MongoDB
// @route   POST /api/platform/youtube/progress
// @access  Private
export const recordYoutubeLearningXp = async (req, res, next) => {
  try {
    const { xp = 25, isQuiz = false, videoId, title, channelTitle, topic } = req.body;
    const updatedUser = await rewardUserActivity(req.user._id, {
      xpDelta: Math.min(100, Number(xp) || 25),
      lessonsDelta: isQuiz ? 0 : 1,
      quizzesDelta: isQuiz ? 1 : 0,
    });

    if (updatedUser && videoId && title) {
      const existing = (updatedUser.watchedYouTubeVideos || []).filter((v) => v.videoId !== videoId);
      updatedUser.watchedYouTubeVideos = [
        { videoId, title, channelTitle: channelTitle || '', topic: topic || '', watchedAt: new Date() },
        ...existing,
      ].slice(0, 20);
      await updatedUser.save();
    }

    res.status(200).json({
      success: true,
      data: { xp: updatedUser?.xp, level: updatedUser?.level },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Submit contact / accommodation request to MongoDB
// @route   POST /api/platform/contact
// @access  Public
export const submitSupportRequest = async (req, res, next) => {
  try {
    const { name, email, type, subject, message, accommodationDetails } = req.body;
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ success: false, message: 'Name, email, subject, and message are required' });
    }

    const ticket = await SupportTicket.create({
      name,
      email,
      type: type || 'contact',
      subject,
      message,
      accommodationDetails: accommodationDetails || '',
    });

    res.status(201).json({
      success: true,
      message: 'Your request has been saved to our database! Our accessibility & support team will respond shortly.',
      data: ticket,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Build offline study pack + live transcript for any YouTube video or chapter
// @route   POST /api/platform/youtube/study-pack
// @access  Private
export const getYoutubeStudyPack = async (req, res, next) => {
  try {
    const {
      videoId = '',
      videoTitle = 'YouTube Lesson',
      videoDescription = '',
      channelTitle = 'YouTube Educator',
      playlistTitle = 'Curated Video Learning',
      chapterTitle = '',
      startSeconds = 0,
      endSeconds = 0,
    } = req.body || {};

    if (!videoId) {
      return res.status(400).json({ success: false, message: 'videoId is required' });
    }

    const details = await fetchYouTubeVideoDetails(videoId).catch(() => null);
    let segments = details?.transcriptSegments || [];
    const start = Number(startSeconds) || 0;
    const end = Number(endSeconds) || 0;
    if (end > start && segments.length > 0) {
      const sliced = segments.filter((s) => s.start >= Math.max(0, start - 3) && s.start <= end + 3);
      if (sliced.length > 0) segments = sliced;
    }

    const quizQuestions = await generateVideoLearningQuiz({
      videoId,
      videoTitle: details?.title || videoTitle,
      videoDescription: details?.shortDescription || videoDescription,
      chapterTitle,
      startSeconds: start,
      endSeconds: end,
      videoDetails: details,
      count: 5,
    });

    const videoUrl = `https://www.youtube.com/watch?v=${videoId}${start > 0 ? `&t=${start}s` : ''}`;
    const pack = buildOfflineStudyPack({
      courseTitle: playlistTitle,
      moduleTitle: chapterTitle ? details?.title || videoTitle : '',
      lessonTitle: chapterTitle || details?.title || videoTitle,
      instructorName: details?.author || channelTitle,
      duration: details?.duration || '',
      videoUrl,
      lessonNotes: details?.shortDescription || videoDescription,
      transcript: segments.length > 0 ? segments.map((s) => s.text).join(' ') : details?.transcript || '',
      transcriptSegments: segments,
      chapters: details?.chapters || [],
      resources: [
        {
          title: `${chapterTitle || details?.title || videoTitle} — Direct Video Reference`,
          type: 'guide',
          description: 'Reference link for offline review.',
          content: `YouTube URL: ${videoUrl}\nChannel: ${details?.author || channelTitle}`,
        },
      ],
      quiz: { questions: quizQuestions },
    });

    res.status(200).json({ success: true, data: pack });
  } catch (error) {
    next(error);
  }
};
