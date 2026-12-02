import ChatConversation from '../models/ChatConversation.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import CommunityThread from '../models/CommunityThread.js';
import Event from '../models/Event.js';
import User from '../models/User.js';
import KnowledgeArticle from '../models/KnowledgeArticle.js';
import { calculateLevel, xpForNextLevel } from '../utils/gamificationHelper.js';
import { fetchLiveYouTubeVideos } from '../utils/youtubeFetcher.js';
import {
  matchPlaybookTopic,
  formatPlaybookResponse,
  formatConversationalFact,
} from '../utils/aiTutorFormatter.js';

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'could', 'define', 'describe',
  'difference', 'between', 'do', 'does', 'explain', 'for', 'from', 'give', 'help', 'how',
  'i', 'in', 'is', 'it', 'me', 'mean', 'meaning', 'my', 'of', 'on', 'or', 'please',
  'should', 'tell', 'that', 'the', 'this', 'to', 'what', 'when', 'where', 'which',
  'who', 'why', 'will', 'with', 'work', 'works', 'would', 'you', 'your', 'more', 'about',
]);

const BROAD_DOMAIN_TOKENS = new Set(['react', 'python', 'javascript', 'web', 'data', 'design', 'course', 'courses', 'learn', 'tutorial']);

const SYNONYMS = {
  asl: ['sign', 'language', 'pip'],
  deaf: ['sign', 'language', 'captions', 'transcript'],
  blind: ['screen', 'reader', 'nvda', 'voiceover', 'jaws', 'aria'],
  nvda: ['screen', 'reader', 'shortcuts', 'aria'],
  voiceover: ['screen', 'reader', 'shortcuts'],
  a11y: ['accessibility', 'wcag', 'aria'],
  wcag: ['accessibility', 'contrast', 'pour', 'aria'],
  dyslexia: ['opendyslexic', 'font', 'spacing', 'reading'],
  cert: ['certificate', 'completion'],
  workshop: ['event', 'live'],
};

function tokenizeQuery(text) {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));

  const expanded = new Set(raw);
  for (const w of raw) {
    if (SYNONYMS[w]) SYNONYMS[w].forEach((syn) => expanded.add(syn));
  }
  return { raw, expanded: Array.from(expanded) };
}

function scoreField(text, tokens) {
  if (!text || tokens.length === 0) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const t of tokens) {
    if (lower.includes(t)) hits += 1;
  }
  return hits;
}

async function fetchExternalFactualSummary(query) {
  const cleanQ = query
    .replace(/^(what is|what are|explain|define|how does|how do|tell me about|difference between)\s+/i, '')
    .replace(/[?!.]+$/, '')
    .trim();

  try {
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(cleanQ)}&format=json&srlimit=3`, { signal: AbortSignal.timeout(5000) }
    );
    if (searchRes.ok) {
      const searchJson = await searchRes.json();
      const topTitle = searchJson?.query?.search?.[0]?.title;
      if (topTitle) {
        const sumRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topTitle)}`, { signal: AbortSignal.timeout(5000) }
        );
        if (sumRes.ok) {
          const sumJson = await sumRes.json();
          if (sumJson?.extract && sumJson.type !== 'disambiguation') {
            return {
              title: sumJson.title,
              extract: sumJson.extract,
              url: sumJson.content_urls?.desktop?.page || '',
              source: 'Wikipedia',
            };
          }
        }
      }
    }
  } catch {
    // fallback
  }

  try {
    const ddgRes = await fetch(
      `https://api.duckduckgo.com/?q=${encodeURIComponent(cleanQ)}&format=json&no_html=1&skip_disambig=1`, { signal: AbortSignal.timeout(5000) }
    );
    if (ddgRes.ok) {
      const ddg = await ddgRes.json();
      const abstract = ddg.AbstractText || ddg.Answer;
      if (abstract) {
        return {
          title: ddg.Heading || cleanQ,
          extract: abstract,
          url: ddg.AbstractURL || '',
          source: ddg.AbstractSource || 'Reference',
        };
      }
    }
  } catch {
    // ignore
  }

  return null;
}

// Optional multi-provider real LLM support (Gemini / OpenAI / Groq / Anthropic) when keys exist in backend/.env
async function callConfiguredLLM(systemPrompt, history, query) {
  const msgs = history.slice(-6).map((m) => ({ role: m.role, content: m.content }));

  if (process.env.OLLAMA_MODEL) {
    try {
      const endpoint = new URL('/api/chat', process.env.OLLAMA_URL || 'http://127.0.0.1:11434');
      const response = await fetch(endpoint, {
        method: 'POST', signal: AbortSignal.timeout(60000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: process.env.OLLAMA_MODEL, stream: false,
          messages: [{ role: 'system', content: systemPrompt }, ...msgs, { role: 'user', content: query }] }),
      });
      if (response.ok) {
        const reply = (await response.json()).message?.content;
        if (reply?.trim()) return reply;
      }
    } catch {
      // Continue to the next configured provider.
    }
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(process.env.GEMINI_MODEL || 'gemini-2.5-flash')}:generateContent?key=${process.env.GEMINI_API_KEY}`,
        {
          method: 'POST',
          signal: AbortSignal.timeout(20000),
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: `${systemPrompt}\n\nConversation:\n${msgs.map((m) => `${m.role}: ${m.content}`).join('\n')}\n\nUser: ${query}`,
                  },
                ],
              },
            ],
          }),
        }
      );
      if (res.ok) {
        const j = await res.json();
        const text = j?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      }
    } catch {
      // fall through
    }
  }

  if (process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY) {
    const isGroq = !process.env.OPENAI_API_KEY && Boolean(process.env.GROQ_API_KEY);
    const endpoint = isGroq
      ? 'https://api.groq.com/openai/v1/chat/completions'
      : 'https://api.openai.com/v1/chat/completions';
    const apiKey = process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY;
    const model = isGroq ? (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile') : (process.env.OPENAI_MODEL || 'gpt-4o-mini');

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
          signal: AbortSignal.timeout(20000),
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: systemPrompt }, ...msgs, { role: 'user', content: query }],
          temperature: 0.5,
        }),
      });
      if (res.ok) {
        const j = await res.json();
        const text = j?.choices?.[0]?.message?.content;
        if (text) return text;
      }
    } catch {
      // fall through
    }
  }

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
          signal: AbortSignal.timeout(20000),
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': process.env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-3-5-sonnet-latest',
          max_tokens: 1024,
          system: systemPrompt,
          messages: [...msgs, { role: 'user', content: query }],
        }),
      });
      if (res.ok) {
        const j = await res.json();
        const text = j?.content?.[0]?.text;
        if (text) return text;
      }
    } catch {
      // fall through
    }
  }

  return null;
}

async function generateTutorReply(userId, query, history = [], language = 'en') {
  const qTrim = query.trim();
  const qLower = qTrim.toLowerCase();

  // Natural conversational greetings & small talk
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|yo|hola)\b[!.]*$/i.test(qTrim)) {
    const u = await User.findById(userId).select('name xp level');
    return {
      content: `Hey ${u?.name || 'there'}! 👋 Great to see you back.\n\nYou're currently at **Level ${u?.level || 1}** with **${(u?.xp || 0).toLocaleString()} XP**. What would you like to work on today—exploring a coding concept, reviewing a course lesson, or checking your learning progress?`,
      sources: [],
    };
  }

  if (/^(thanks|thank you|thx|awesome|great|nice)\b[!.]*$/i.test(qTrim)) {
    return {
      content: `You're very welcome! Let me know whenever you want to dive into another concept, debug some code, or practice with a quick quiz.`,
      sources: [],
    };
  }

  if (/^(who are you|what can you do|help me)\b[?!.]*$/i.test(qTrim)) {
    return {
      content: `I'm **BeyonDextra AI**, your personal learning & accessibility assistant.\n\nHere's how I can help you right now:\n- **Explain concepts & code**: Ask about React hooks, Python, SQL, CSS, algorithms, or web accessibility with clear examples.\n- **Track your progress**: Ask *"Show my current progress"* to see your live MongoDB XP, level, badges, and next lessons.\n- **Find real YouTube courses**: Ask for tutorials on any subject and jump straight into them.\n- **Platform & Accessibility support**: Learn keyboard shortcuts (NVDA, VoiceOver), Sign Language PiP, or upcoming live workshops.`,
      sources: [],
    };
  }

  const { raw: rawTokens, expanded: expandedTokens } = tokenizeQuery(query);
  const isFollowUp =
    /^(tell me more|more details|explain further|give me an example|show example|simpler|quiz me|another example|what about|why\??|how\??|expand on that|in simpler terms)/i.test(
      qTrim
    ) || rawTokens.length === 0;

  let effectiveQuery = query;
  let tokens = expandedTokens;
  if (isFollowUp && history.length > 0) {
    const prevUserMsgs = history
      .filter((m) => m.role === 'user')
      .slice(-2)
      .map((m) => m.content)
      .join(' ');
    if (prevUserMsgs) {
      effectiveQuery = `${prevUserMsgs} ${query}`;
      tokens = Array.from(new Set([...tokens, ...tokenizeQuery(prevUserMsgs).expanded]));
    }
  }

  const [user, enrollments, courses, articles, threads, events] = await Promise.all([
    User.findById(userId).select('name role xp level streak badges watchedYouTubeVideos'),
    Enrollment.find({ user: userId }).populate('course', 'title category level duration modules'),
    Course.find({}).select('title description category level duration instructorName rating enrolledCount accessibilityFeatures modules'),
    KnowledgeArticle.find({}),
    CommunityThread.find({}).sort({ isSolved: -1, views: -1 }).limit(20),
    Event.find({}).sort({ scheduledAt: 1 }),
  ]);

  const userName = user?.name || 'Learner';
  const userXp = user?.xp || 0;
  const userLevel = user?.level || calculateLevel(userXp);
  const nextLevelXp = xpForNextLevel(userLevel);

  const enrolledSummaries = enrollments
    .filter((e) => e.course)
    .map((e) => {
      const allLessons = (e.course.modules || []).flatMap((m) => m.lessons || []);
      const nextLesson = allLessons.find((l) => !e.completedLessons.includes(l._id.toString())) || allLessons[0];
      return {
        courseId: e.course._id.toString(),
        title: e.course.title,
        progress: e.progress || 0,
        completedCount: e.completedLessons.length,
        totalLessons: allLessons.length,
        nextLessonId: nextLesson?._id?.toString(),
        nextLessonTitle: nextLesson?.title,
        quizzesPassed: (e.quizAttempts || []).filter((a) => a.passed).length,
      };
    });

  const specificRawTokens = rawTokens.filter((t) => !BROAD_DOMAIN_TOKENS.has(t));

  const rankedArticles = articles
    .map((a) => {
      const titleTagText = `${a.title} ${(a.tags || []).join(' ')}`.toLowerCase();
      const fullText = `${titleTagText} ${a.summary} ${a.content}`.toLowerCase();
      const titleTagHits = scoreField(titleTagText, tokens);
      const specificHits = specificRawTokens.length > 0 ? scoreField(fullText, specificRawTokens) : titleTagHits;
      const coverage = specificRawTokens.length > 0 ? specificHits / specificRawTokens.length : 1;
      const score = titleTagHits * 3 + specificHits * 4 + scoreField(a.content, tokens);
      return { article: a, score, coverage };
    })
    .filter((x) => x.score >= 5 && x.coverage >= 0.5)
    .sort((a, b) => b.score - a.score);

  const rankedCourses = courses
    .map((c) => {
      const cText = `${c.title} ${c.category} ${c.description}`.toLowerCase();
      const cHits = scoreField(cText, tokens);
      const lessonMatches = [];
      for (const mod of c.modules || []) {
        for (const les of mod.lessons || []) {
          const lText = `${les.title} ${les.transcript || ''}`.toLowerCase();
          const lHits = scoreField(lText, tokens);
          const specificLessonHits = specificRawTokens.length > 0 ? scoreField(lText, specificRawTokens) : lHits;
          if (lHits >= 2 || specificLessonHits >= 1) {
            lessonMatches.push({ lesson: les, score: lHits * 2 + specificLessonHits * 3 });
          }
        }
      }
      lessonMatches.sort((a, b) => b.score - a.score);
      return { course: c, score: cHits * 2 + (lessonMatches[0]?.score || 0), topLesson: lessonMatches[0]?.lesson || null };
    })
    .filter((x) => x.score >= 4)
    .sort((a, b) => b.score - a.score);

  const rankedThreads = threads
    .map((t) => {
      const text = `${t.title} ${t.content} ${(t.replies || []).map((r) => r.content).join(' ')}`.toLowerCase();
      const hits = scoreField(text, specificRawTokens.length > 0 ? specificRawTokens : tokens);
      return { thread: t, score: hits };
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score);

  const rankedEvents = events
    .map((ev) => ({
      event: ev,
      score: scoreField(`${ev.title} ${ev.description} ${ev.category} ${ev.instructor}`, tokens),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const sources = [];

  // 1. Personal progress / XP / certificates
  if (/\b(my progress|current progress|my stats|my xp|my level|my courses?|enrolled|certificates?|streak|badges?|dashboard|next lesson)\b/.test(qLower)) {
    const enrolledLines =
      enrolledSummaries.length > 0
        ? enrolledSummaries
            .map(
              (e) =>
                `- **${e.title}**: **${e.progress}%** complete (${e.completedCount}/${e.totalLessons} lessons, ${e.quizzesPassed} quiz passed)${
                  e.progress < 100 && e.nextLessonTitle ? ` — Next: *${e.nextLessonTitle}*` : ' — ✅ Completed! Certificate ready on Profile'
                }`
            )
            .join('\n')
        : '- You haven’t enrolled in any platform courses yet. Browse **Courses** to get started!';

    const ytCount = user?.watchedYouTubeVideos?.length || 0;
    const badgeList = (user?.badges || []).map((b) => b.name).join(', ') || 'None yet';

    const content = `### Your Learning Snapshot, ${userName}

- **Level & XP**: Level **${userLevel}** • **${userXp.toLocaleString()} XP** (${Math.max(0, nextLevelXp - userXp)} XP to Level ${userLevel + 1})
- **Streak & Videos**: **${user?.streak || 1}-day** streak • **${ytCount}** YouTube video(s) watched
- **Earned Badges (${(user?.badges || []).length})**: ${badgeList}

### Enrolled Courses
${enrolledLines}

Would you like to jump right back into your next lesson or take a practice quiz?`;

    if (enrolledSummaries[0]) {
      sources.push({
        type: 'course',
        title: enrolledSummaries[0].title,
        subtitle: `${enrolledSummaries[0].progress}% complete`,
        route: enrolledSummaries[0].nextLessonId
          ? `/courses/${enrolledSummaries[0].courseId}/lessons/${enrolledSummaries[0].nextLessonId}`
          : `/courses/${enrolledSummaries[0].courseId}`,
      });
    }
    return { content, sources };
  }

  // 2. Upcoming events / workshops
  if (/\b(upcoming events?|platform events?|workshops?|webinars?)\b/.test(qLower)) {
    const list = (rankedEvents.length > 0 ? rankedEvents.map((r) => r.event) : events).slice(0, 3);
    const lines = list
      .map(
        (ev) =>
          `- **${ev.title}** (*${ev.dateLabel}*) — Hosted by ${ev.instructor}\n  Accessibility: ${(ev.accessibilitySupport || []).join(', ')}`
      )
      .join('\n');
    return {
      content: `### Upcoming Live Workshops & Q&As\n\n${lines}\n\nYou can reserve your seat with one click on your **Dashboard** under *Upcoming Events*.`,
      sources: [
        { type: 'event', title: 'Upcoming Workshops & Live Q&As', subtitle: `${events.length} events scheduled`, route: '/dashboard' },
      ],
    };
  }

  // 3. Course catalog / recommendation questions
  if (/\b(recommend|which course|all courses|catalog|what can i learn|start learning)\b/.test(qLower) && specificRawTokens.length <= 2) {
    const topCourses = (rankedCourses.length > 0 ? rankedCourses.map((x) => x.course) : courses).slice(0, 4);
    const lines = topCourses
      .map((c) => `- **${c.title}** (*${c.category} • ${c.level} • ${c.duration}*) — ⭐ ${c.rating}`)
      .join('\n');
    return {
      content: `### Recommended Courses on BeyonDextra\n\nAll of these courses come with real YouTube video lessons, transcripts, Sign Language PiP, and graded quizzes:\n\n${lines}\n\nTell me which topic excites you most—or search any topic on **Courses** to pull live courses directly from YouTube!`,
      sources: topCourses.slice(0, 2).map((c) => ({
        type: 'course',
        title: c.title,
        subtitle: `${c.category} • ${c.level}`,
        route: `/courses/${c._id}`,
      })),
    };
  }

  // 4. Real configured LLM (Gemini / OpenAI / Groq / Anthropic) grounded with MongoDB + YouTube + Wiki
  if (
    process.env.GEMINI_API_KEY ||
    process.env.OPENAI_API_KEY ||
    process.env.GROQ_API_KEY ||
    process.env.ANTHROPIC_API_KEY || process.env.OLLAMA_MODEL
  ) {
    const systemPrompt = `You are a learning tutor. Answer the student's actual question in the selected interface language (${language}). Use the conversation for follow-ups. Explain with a worked example when helpful. Available courses: ${courses.map(c => c.title).join(', ')}.`;
    const answer = await callConfiguredLLM(systemPrompt, history, query);
    if (answer) return { content: answer, sources: [] };
  }

  // 5. Playbook (ChatGPT/Claude-quality structured technical explanations + real YouTube tutorials)
  const playbookHit = matchPlaybookTopic(effectiveQuery);
  if (playbookHit) {
    const ytVideos = await fetchLiveYouTubeVideos(`${playbookHit.title.replace(/`/g, '')} tutorial`, 2);
    if (rankedCourses[0]) {
      sources.push({
        type: 'course',
        title: rankedCourses[0].course.title,
        subtitle: `${rankedCourses[0].course.category} • ${rankedCourses[0].course.level}`,
        route: `/courses/${rankedCourses[0].course._id}`,
      });
    }
    ytVideos.forEach((v) =>
      sources.push({
        type: 'lesson',
        title: v.title,
        subtitle: `YouTube • ${v.channelTitle}`,
        route: `https://www.youtube.com/watch?v=${v.videoId}`,
      })
    );
    return { content: formatPlaybookResponse(playbookHit), sources: sources.slice(0, 3) };
  }

  // 6. High-confidence MongoDB KnowledgeArticle match
  if (rankedArticles.length > 0) {
    const art = rankedArticles[0].article;
    const parts = [`### ${art.title}\n\n${art.content}`];
    if (art.codeExample) {
      parts.push(`### Example\n\`\`\`\n${art.codeExample}\n\`\`\``);
    }
    sources.push({
      type: 'guide',
      title: art.title,
      subtitle: art.summary,
      route: art.relatedRoute || '/courses',
    });

    if (rankedCourses[0]) {
      const { course, topLesson } = rankedCourses[0];
      sources.push({
        type: 'course',
        title: course.title,
        subtitle: `${course.category} • ${course.level}`,
        route: `/courses/${course._id}`,
      });
      if (topLesson) {
        sources.push({
          type: 'lesson',
          title: topLesson.title,
          subtitle: `${topLesson.duration || '10 min'} • Transcript & Quiz`,
          route: `/courses/${course._id}/lessons/${topLesson._id}`,
        });
      }
    }

    if (rankedThreads[0]?.thread.replies?.[0]) {
      const t = rankedThreads[0].thread;
      parts.push(`### Community Insight\nFrom *"${t.title}"* (${t.replies[0].authorName}):\n> ${t.replies[0].content}`);
      sources.push({
        type: 'community',
        title: t.title,
        subtitle: `${t.replies.length} replies`,
        route: '/community',
      });
    }

    parts.push(`Would you like me to dive deeper into any of those steps or suggest a related YouTube lesson?`);
    return { content: parts.join('\n\n'), sources: sources.slice(0, 3) };
  }

  // 7. Live Conversational Synthesis from Wikipedia/DDG + Live YouTube Tutorials + MongoDB Auto-Cache
  const externalFact = await fetchExternalFactualSummary(effectiveQuery);
  const ytVideos = /\b(video|youtube|playlist|tutorial)\b/i.test(query)
    ? await fetchLiveYouTubeVideos(`${effectiveQuery} tutorial`, 2) : [];

  if (externalFact) {
    if (rankedCourses[0]) {
      sources.push({
        type: 'course',
        title: rankedCourses[0].course.title,
        subtitle: `${rankedCourses[0].course.category} • ${rankedCourses[0].course.level}`,
        route: `/courses/${rankedCourses[0].course._id}`,
      });
    }
    ytVideos.forEach((v) =>
      sources.push({
        type: 'lesson',
        title: v.title,
        subtitle: `YouTube • ${v.channelTitle}`,
        route: `https://www.youtube.com/watch?v=${v.videoId}`,
      })
    );

    const slug = externalFact.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60);
    if (slug) {
      KnowledgeArticle.findOneAndUpdate(
        { slug },
        {
          $setOnInsert: {
            title: externalFact.title,
            slug,
            category: 'Learned Knowledge',
            tags: rawTokens.slice(0, 6),
            summary: externalFact.extract.slice(0, 140),
            content: externalFact.extract,
            relatedRoute: '/courses',
          },
        },
        { upsert: true }
      ).catch(() => {});
    }

    return {
      content: formatConversationalFact(query, externalFact, ytVideos, rankedCourses[0]?.course || null),
      sources: sources.slice(0, 3),
    };
  }

  if (ytVideos.length > 0 || rankedCourses.length > 0) {
    const parts = [`Here is what I found for **"${query}"**:`];
    if (rankedCourses[0]) {
      parts.push(`- **Platform Course**: **${rankedCourses[0].course.title}** — ${rankedCourses[0].course.description}`);
      sources.push({
        type: 'course',
        title: rankedCourses[0].course.title,
        subtitle: `${rankedCourses[0].course.category} • ${rankedCourses[0].course.level}`,
        route: `/courses/${rankedCourses[0].course._id}`,
      });
    }
    if (ytVideos.length > 0) {
      parts.push(
        `### Recommended YouTube Courses\n${ytVideos.map((v, i) => `${i + 1}. **${v.title}** — *${v.channelTitle}*`).join('\n')}`
      );
      ytVideos.forEach((v) =>
        sources.push({
          type: 'lesson',
          title: v.title,
          subtitle: `YouTube • ${v.channelTitle}`,
          route: `https://www.youtube.com/watch?v=${v.videoId}`,
        })
      );
    }
    parts.push('Let me know what aspect of this topic you want to explore next!');
    return { content: parts.join('\n\n'), sources: sources.slice(0, 3) };
  }

  return {
    content: `I'd love to help with **"${query}"**, ${userName}! Could you share a bit more context—for example, whether you're looking for a conceptual explanation, a code example, or a video course recommendation?`,
    sources: [],
  };
}

// @desc    Get all conversations for logged-in user
// @route   GET /api/chat/conversations
// @access  Private
export const getConversations = async (req, res, next) => {
  try {
    const conversations = await ChatConversation.find({ user: req.user._id })
      .select('title createdAt updatedAt')
      .sort({ updatedAt: -1 });

    res.status(200).json({ success: true, data: conversations });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new conversation
// @route   POST /api/chat/conversations
// @access  Private
export const createConversation = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.create({
      user: req.user._id,
      title: req.body.title || 'New Chat',
      messages: [],
    });

    res.status(201).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single conversation with messages
// @route   GET /api/chat/conversations/:id
// @access  Private
export const getConversationById = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    res.status(200).json({ success: true, data: conversation });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a conversation
// @route   DELETE /api/chat/conversations/:id
// @access  Private
export const deleteConversation = async (req, res, next) => {
  try {
    const conversation = await ChatConversation.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    res.status(200).json({ success: true, message: 'Conversation deleted' });
  } catch (error) {
    next(error);
  }
};

// @desc    Send message in conversation and receive realistic AI tutor response
// @route   POST /api/chat/conversations/:id/messages
// @access  Private
export const sendChatMessage = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ success: false, message: 'Message content is required' });
    }

    const conversation = await ChatConversation.findOne({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!conversation) {
      return res.status(404).json({ success: false, message: 'Conversation not found' });
    }

    const userMsg = { role: 'user', content: content.trim(), sources: [], createdAt: new Date() };
    conversation.messages.push(userMsg);

    if (conversation.title === 'New Chat' || conversation.messages.length === 1) {
      conversation.title = content.trim().slice(0, 50);
    }

    const { content: replyText, sources } = await generateTutorReply(
      req.user._id,
      content.trim(),
      conversation.messages.slice(-7, -1),
      ['en', 'hi', 'ja', 'es', 'fr', 'de'].includes(req.body.language) ? req.body.language : 'en'
    );

    const assistantMsg = {
      role: 'assistant',
      content: replyText,
      sources: sources || [],
      createdAt: new Date(),
    };
    conversation.messages.push(assistantMsg);

    await conversation.save();

    const savedUserMsg = conversation.messages[conversation.messages.length - 2];
    const savedAssistantMsg = conversation.messages[conversation.messages.length - 1];

    res.status(201).json({
      success: true,
      data: {
        conversationTitle: conversation.title,
        userMessage: savedUserMsg,
        assistantMessage: savedAssistantMsg,
      },
    });
  } catch (error) {
    next(error);
  }
};
