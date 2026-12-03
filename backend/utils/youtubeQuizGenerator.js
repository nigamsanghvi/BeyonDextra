import { createHash, randomInt } from 'node:crypto';
import { lessonConcepts } from './lessonConcepts.js';
import { fetchYouTubeVideoDetails, formatSecondsToDuration } from './youtubeFetcher.js';

const GENERIC_STOPWORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'almost', 'alone', 'along', 'already', 'also',
  'although', 'always', 'among', 'another', 'anyone', 'anything', 'around', 'because', 'become',
  'before', 'being', 'below', 'between', 'beyond', 'course', 'tutorial', 'video', 'youtube',
  'learn', 'learning', 'lesson', 'module', 'chapter', 'intro', 'introduction', 'welcome',
  'subscribe', 'channel', 'watch', 'click', 'link', 'description', 'below', 'thanks', 'today',
  'going', 'really', 'thing', 'things', 'something', 'someone', 'using', 'makes', 'every',
  'there', 'their', 'these', 'those', 'through', 'under', 'until', 'where', 'which', 'while',
  'would', 'could', 'should', 'other', 'first', 'second', 'third', 'example', 'examples',
]);

function cleanText(str = '') {
  return String(str)
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[#*_`>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncate(str = '', max = 115) {
  const s = cleanText(str);
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function shuffleOptions(options) {
  const result = [...options];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function randomizeVideoAnswers(question) {
  const order = shuffleOptions(question.options.map((_, index) => index));
  return { ...question, options: order.map(index => question.options[index]), correctIndex: order.indexOf(question.correctIndex) };
}

function deterministicShuffle(arr, seedStr = '') {
  const out = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  for (let i = out.length - 1; i > 0; i--) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function buildQuestionObj(question, correctText, distractors, explanation, seedKey) {
  const uniqueOpts = [cleanText(correctText)];
  for (const d of distractors) {
    const cleaned = cleanText(d);
    if (cleaned && !uniqueOpts.some((u) => u.toLowerCase() === cleaned.toLowerCase())) {
      uniqueOpts.push(cleaned);
    }
    if (uniqueOpts.length >= 4) break;
  }
  while (uniqueOpts.length < 3) {
    uniqueOpts.push(`None of the concepts demonstrated in ${seedKey.slice(0, 28)}`);
  }
  const indexed = uniqueOpts.map((text, idx) => ({ text, isCorrect: idx === 0 }));
  const shuffled = deterministicShuffle(indexed, `${seedKey}:${question}`);
  return {
    question: cleanText(question),
    options: shuffled.map((o) => o.text),
    correctIndex: shuffled.findIndex((o) => o.isCorrect),
    explanation: cleanText(explanation),
  };
}

function extractSentences(text = '') {
  return cleanText(text)
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 240);
}

function extractMeaningfulKeywords(text = '', rawKeywords = []) {
  const fromMeta = (rawKeywords || [])
    .map((k) => cleanText(k))
    .filter((k) => k.length >= 3 && k.length <= 36 && !GENERIC_STOPWORDS.has(k.toLowerCase()));

  const wordCounts = new Map();
  const words = cleanText(text)
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !GENERIC_STOPWORDS.has(w) && !/^\d+$/.test(w));

  for (const w of words) {
    wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
  }
  const topWords = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([w]) => w);

  const merged = [];
  for (const k of [...fromMeta, ...topWords]) {
    if (!merged.some((m) => m.toLowerCase() === k.toLowerCase())) merged.push(k);
  }
  return merged.slice(0, 12);
}

async function tryLlmQuizGeneration({ title, contextText, chapters, count }) {
  const prompt = [
    `Generate exactly ${count} multiple-choice quiz questions based strictly on the learnings in this YouTube lesson.`,
    `Lesson Title: ${title}`,
    chapters.length ? `Chapters: ${chapters.map((c) => c.title).join(' | ')}` : '',
    `Lesson Transcript / Notes:\n${contextText.slice(0, 4500)}`,
    `Return ONLY a valid JSON array of ${count} objects with keys: "question" (string), "options" (array of 4 strings), "correctIndex" (number 0-3), "explanation" (string).`,
    `Do NOT ask generic study-habit questions; test actual concepts, terms, syntax, or steps taught in the lesson.`,
  ]
    .filter(Boolean)
    .join('\n\n');

  const parseJsonArray = (raw = '') => {
    const match = raw.match(/\[[\s\S]*\]/);
    if (!match) return null;
    try {
      const parsed = JSON.parse(match[0]);
      if (!Array.isArray(parsed)) return null;
      const valid = parsed.filter(
        (q) =>
          typeof q?.question === 'string' &&
          Array.isArray(q?.options) &&
          q.options.length >= 3 &&
          Number.isInteger(q?.correctIndex) &&
          q.correctIndex >= 0 &&
          q.correctIndex < q.options.length
      );
      const unique = [...new Map(valid.map(q => [q.question.trim().toLowerCase(), q])).values()];
      return unique.length >= count ? unique.slice(0, count) : null;
    } catch {
      return null;
    }
  };

  if (process.env.GROQ_API_KEY) {
    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseJsonArray(json.choices?.[0]?.message?.content);
        if (parsed) return parsed;
      }
    } catch { /* fall through */ }
  }

  if (process.env.OPENAI_API_KEY) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseJsonArray(json.choices?.[0]?.message?.content);
        if (parsed) return parsed;
      }
    } catch { /* fall through */ }
  }

  if (process.env.OLLAMA_MODEL) {
    try {
      const base = process.env.OLLAMA_URL || 'http://127.0.0.1:11434';
      const res = await fetch(`${base}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: process.env.OLLAMA_MODEL, prompt, stream: false }),
      });
      if (res.ok) {
        const json = await res.json();
        const parsed = parseJsonArray(json.response);
        if (parsed) return parsed;
      }
    } catch { /* fall through */ }
  }

  return null;
}

function buildDeterministicVideoQuiz({
  title,
  chapterTitle = '',
  description = '',
  transcript = '',
  chapters = [],
  keywords = [],
  duration = '',
  count = 10,
}) {
  const focusTitle = chapterTitle || title || 'This Lesson';
  const combinedSource = [transcript, description, chapters.map((c) => c.title).join('. ')].filter(Boolean).join('\n');
  const extractedKeywords = extractMeaningfulKeywords(`${focusTitle} ${combinedSource}`, keywords);
  const transcriptSentences = extractSentences(transcript);
  const descSentences = extractSentences(description);
  const allSentences = [...transcriptSentences, ...descSentences];

  const questions = [];
  const usedQuestions = new Set();

  const pushQuestion = (qObj) => {
    if (!qObj || !qObj.question || usedQuestions.has(qObj.question)) return;
    usedQuestions.add(qObj.question);
    questions.push(qObj);
  };

  const concepts = lessonConcepts.find(([pattern]) => pattern.test(focusTitle))?.[1] || [];
  for (const [index, [answer, prompt]] of concepts.entries()) {
    const distractors = [1, 3, 6].map(offset => concepts[(index + offset) % concepts.length][0]);
    pushQuestion(buildQuestionObj(prompt, answer, distractors, answer + ': ' + prompt.split('? ').pop(), focusTitle));
  }

  // 1. Definition / Explanation sentences directly from the video transcript or description
  const conceptMatchers = [
    /^([A-Za-z0-9+#._ -]{3,42}?)\s+(?:is|are|refers to|means)\s+(.{20,130})/i,
    /(?:we use|you can use|used to|helps you|allows you to)\s+([A-Za-z0-9+#._ -]{3,40}?)\s+(?:to|for)\s+(.{18,120})/i,
  ];

  for (const sentence of allSentences) {
    if (questions.length >= count) break;
    for (const regex of conceptMatchers) {
      const m = sentence.match(regex);
      if (m && m[1] && m[2]) {
        const subject = cleanText(m[1]);
        const predicate = truncate(m[2], 105);
        if (subject.length >= 3 && predicate.length >= 18) {
          pushQuestion(
            buildQuestionObj(
              `According to "${truncate(focusTitle, 52)}", what is true about ${subject}?`,
              predicate,
              [
                `${subject} removes all structure and prevents debugging`,
                `${subject} is only usable in offline spreadsheet exports`,
                `${subject} disables keyboard input and runtime validation`,
              ],
              `As explained in this lesson: "${truncate(sentence, 140)}"`,
              focusTitle
            )
          );
          break;
        }
      }
    }
  }

  // 2. Chapter-specific / sequence questions when the video has YouTube chapters
  if (chapters.length >= 2 && questions.length < count) {
    if (chapterTitle) {
      const idx = chapters.findIndex((c) => c.title.toLowerCase() === chapterTitle.toLowerCase());
      const current = idx >= 0 ? chapters[idx] : null;
      const nextChapter = idx >= 0 && idx + 1 < chapters.length ? chapters[idx + 1] : null;
      if (current) {
        pushQuestion(
          buildQuestionObj(
            `What is the primary focus of the chapter "${truncate(current.title, 55)}"?`,
            transcriptSentences[0]
              ? truncate(transcriptSentences[0], 105)
              : `Applying ${current.title} step-by-step within ${truncate(title, 45)}`,
            [
              'Configuring unrelated legacy BIOS firmware registers',
              'Bypassing all error handling and user verification',
              'Replacing structured logic with random unindexed strings',
            ],
            `This chapter (${current.duration || 'timed segment'}) teaches ${current.title}.`,
            current.title
          )
        );
      }
      if (nextChapter && questions.length < count) {
        pushQuestion(
          buildQuestionObj(
            `In the course flow of "${truncate(title, 48)}", which topic follows "${truncate(chapterTitle, 40)}"?`,
            nextChapter.title,
            [
              'Unrelated analog circuit soldering',
              'Deleting project dependencies before compiling',
              'Manual punch-card batch scheduling',
            ],
            `After "${chapterTitle}", the video progresses to "${nextChapter.title}" (at ${formatSecondsToDuration(nextChapter.startSeconds)}).`,
            nextChapter.title
          )
        );
      }
    } else {
      const sampleChapters = chapters.slice(0, 4).map((c) => c.title);
      pushQuestion(
        buildQuestionObj(
          `Which sequence of topics is taught across the chapters of "${truncate(title, 50)}"?`,
          sampleChapters.join(' → '),
          [
            'BIOS Assembly → CRT Calibration → Fax Routing',
            'COBOL Tape Backup → Floppy Formatting → Dial-up Modems',
            'Removing Semantic Structure → Disabling Keyboard Focus',
          ],
          `This video is organized into ${chapters.length} chapters starting with: ${sampleChapters.join(', ')}.`,
          title
        )
      );
    }
  }

  // 3. Key takeaways pulled from actual transcript/description sentences
  const informativeSentences = allSentences.filter(
    (s) =>
      s.length >= 45 &&
      !/subscribe|like this video|follow me|patreon|sponsor|discount code|check out my/i.test(s)
  );
  for (let i = 0; i < informativeSentences.length && questions.length < count; i += 2) {
    const sent = informativeSentences[i];
    const kw = extractedKeywords[i % Math.max(1, extractedKeywords.length)] || focusTitle;
    pushQuestion(
      buildQuestionObj(
        `Which takeaway matches what the instructor explains about ${kw} in "${truncate(focusTitle, 45)}"?`,
        truncate(sent, 108),
        [
          `${kw} cannot be tested or reused once written`,
          `${kw} should always be avoided in modern projects`,
          `${kw} only works when all accessibility attributes are removed`,
        ],
        `From the video content: "${truncate(sent, 150)}"`,
        `${focusTitle}-${i}`
      )
    );
  }

  // 4. Keyword & scope synthesis question
  if (questions.length < count && extractedKeywords.length >= 2) {
    const topGroup = extractedKeywords.slice(0, 4).join(', ');
    pushQuestion(
      buildQuestionObj(
        `Which set of core concepts is emphasized in "${truncate(focusTitle, 52)}"${duration ? ` (${duration})` : ''}?`,
        topGroup,
        [
          'Kernel driver interrupts, DMA paging, and IRQ routing',
          'Thermal paste viscosity, fan PWM curves, and PCIe lanes',
          'Radio frequency modulation and coaxial impedance matching',
        ],
        `The lesson focuses directly on ${topGroup}.`,
        topGroup
      )
    );
  }

  // 5. Ensure we always reach `count` questions with specific domain-aligned questions
  const domainLower = `${title} ${chapterTitle} ${extractedKeywords.join(' ')}`.toLowerCase();
  const domainPool = [];
  if (/python|django|flask|pandas|numpy/.test(domainLower)) {
    domainPool.push(
      buildQuestionObj(
        `When practicing the Python techniques in "${truncate(focusTitle, 45)}", how are code blocks scoped?`,
        'Consistent indentation defines blocks inside functions, loops, and conditionals',
        ['Curly braces {} are mandatory for every block', 'Semicolons close every loop', 'Indentation is ignored by Python'],
        'Python relies on consistent indentation to structure control flow cleanly.',
        focusTitle
      ),
      buildQuestionObj(
        `What is a best practice when building projects like "${truncate(focusTitle, 45)}" in Python?`,
        'Break logic into small, well-named functions and verify edge cases with sample inputs',
        ['Put all logic into a single global loop with single-letter variables', 'Ignore tracebacks and exceptions', 'Hardcode user secrets in source files'],
        'Modular functions and input validation keep Python programs maintainable and testable.',
        `${focusTitle}-py2`
      )
    );
  } else if (/react|javascript|typescript|frontend|html|css|web|aria|wcag|accessib/.test(domainLower)) {
    domainPool.push(
      buildQuestionObj(
        `Which practice aligns with the web engineering concepts in "${truncate(focusTitle, 45)}"?`,
        'Use semantic HTML elements, clear labels, and predictable state updates',
        ['Replace all buttons and links with unlabelled <div> tags', 'Disable keyboard focus outlines globally', 'Store sensitive tokens in URL query parameters'],
        'Semantic markup and clean state handling improve both accessibility and reliability.',
        focusTitle
      ),
      buildQuestionObj(
        `Why does "${truncate(focusTitle, 45)}" emphasize structured components and clean markup?`,
        'It makes UI behavior predictable for users, assistive technologies, and automated tests',
        ['It prevents CSS stylesheets from loading', 'It disables browser developer tools', 'It forces full page reloads on every keystroke'],
        'Well-structured components support maintainability and screen-reader/keyboard navigation.',
        `${focusTitle}-web2`
      )
    );
  } else if (/data|sql|machine learning|analytics|visual/.test(domainLower)) {
    domainPool.push(
      buildQuestionObj(
        `When applying the data techniques from "${truncate(focusTitle, 45)}", what improves accuracy and clarity?`,
        'Cleaning missing/invalid values first and pairing visuals with clear labels or summaries',
        ['Dropping all column headers before analysis', 'Using identical colors for every series', 'Skipping validation on training/input data'],
        'Data quality checks and clear labeling prevent misleading conclusions.',
        focusTitle
      )
    );
  } else {
    domainPool.push(
      buildQuestionObj(
        `What is the main learning outcome of "${truncate(focusTitle, 52)}"?`,
        `Understanding and applying ${extractedKeywords.slice(0, 3).join(', ') || focusTitle}`,
        [
          'Memorizing unrelated hardware pinouts',
          'Disabling automated verification and documentation',
          'Avoiding structured problem decomposition',
        ],
        `This lesson builds practical fluency in ${extractedKeywords.slice(0, 3).join(', ') || focusTitle}.`,
        focusTitle
      )
    );
  }

  for (const dq of domainPool) {
    if (questions.length >= count) break;
    pushQuestion(dq);
  }

  const genericDomainExtras = [
    buildQuestionObj(
      `Which approach best helps verify your understanding after watching "${truncate(focusTitle, 45)}"?`,
      'Reproducing the concepts in a small working example and checking expected outputs',
      ['Skipping hands-on exercises and deleting notes', 'Memorizing video timestamps without practicing', 'Turning off all error messages'],
      'Building and testing a small working example confirms real comprehension.',
      `${focusTitle}-ex1`
    ),
    buildQuestionObj(
      `What should you inspect first if an implementation from "${truncate(focusTitle, 45)}" behaves unexpectedly?`,
      'Compare inputs, syntax/configuration, and console or error output step by step',
      ['Ignore error messages and rewrite unrelated files', 'Disable input validation', 'Hardcode random outputs'],
      'Tracing inputs and error output isolates the root cause quickly.',
      `${focusTitle}-ex2`
    ),
    buildQuestionObj(
      `How can concepts from "${truncate(focusTitle, 45)}" be applied cleanly in larger projects?`,
      'Organize logic into modular, well-named units with clear documentation',
      ['Duplicate the same logic across every file', 'Avoid naming functions or variables descriptively', 'Remove all automated checks'],
      'Modular, clearly named units keep growing projects easy to maintain.',
      `${focusTitle}-ex3`
    ),
    buildQuestionObj(
      `Why is reviewing edge cases important when applying "${truncate(focusTitle, 45)}"?`,
      'It prevents crashes or broken behavior on empty, unexpected, or boundary inputs',
      ['It ensures only one hardcoded input works', 'It eliminates the need for readable structure', 'It blocks assistive technology access'],
      'Handling boundary and unexpected inputs makes solutions reliable for real users.',
      `${focusTitle}-ex4`
    ),
  ];

  for (const ex of genericDomainExtras) {
    if (questions.length >= count) break;
    pushQuestion(ex);
  }

  const applicationChecks = [
    ['How would you verify a worked example?', 'Compare the observed result with the expected result', 'Count the steps only', 'Check the title only'],
    ['What makes a demonstration reproducible?', 'Recording the inputs, steps and conditions', 'Recording only the final screen', 'Removing setup details'],
    ['What is a prerequisite?', 'A condition that must hold before a step', 'The final output', 'An optional summary'],
    ['How can you isolate the effect of one change?', 'Keep other relevant conditions constant', 'Change every condition together', 'Skip the baseline'],
    ['What evidence reveals a limitation of a method?', 'A valid case where its expected outcome fails', 'Repeating a successful case', 'Renaming the procedure'],
    ['What should a comparison of two methods use?', 'The same task and evaluation criteria', 'Different success criteria for each', 'Only the shorter description'],
  ];
  for (const [prompt, answer, ...alternatives] of applicationChecks) {
    if (questions.length >= count) break;
    pushQuestion(buildQuestionObj(prompt, answer, alternatives, answer, focusTitle));
  }

  return questions.slice(0, count);
}

export async function generateVideoLearningQuiz({
  videoId = '',
  videoTitle = 'Lesson Video',
  videoDescription = '',
  chapterTitle = '',
  startSeconds = 0,
  endSeconds = 0,
  videoDetails = null,
  count = 10,
}) {
  count = Math.max(10, Math.min(20, Math.floor(Number(count)) || 10));
  const details = videoDetails || (videoId ? await fetchYouTubeVideoDetails(videoId) : null);
  const title = details?.title || videoTitle;
  const description = details?.shortDescription || videoDescription || '';
  const keywords = details?.keywords || [];
  const chapters = details?.chapters || [];
  const duration = details?.duration || '';

  let transcript = details?.transcript || '';
  if (
    chapterTitle &&
    Array.isArray(details?.transcriptSegments) &&
    details.transcriptSegments.length > 0 &&
    endSeconds > startSeconds
  ) {
    const sliced = details.transcriptSegments
      .filter((s) => s.start >= Math.max(0, startSeconds - 5) && s.start <= endSeconds + 5)
      .map((s) => s.text)
      .join(' ');
    if (sliced.length >= 60) transcript = sliced;
  }

  const contextText = [transcript, description].filter(Boolean).join('\n\n');
  if (contextText.length >= 80) {
    const llmQuestions = await tryLlmQuizGeneration({
      title: chapterTitle ? `${title} — Chapter: ${chapterTitle}` : title,
      contextText,
      chapters,
      count,
    });
    if (llmQuestions) return llmQuestions.map(randomizeVideoAnswers);
  }

  return buildDeterministicVideoQuiz({
    title,
    chapterTitle,
    description,
    transcript,
    chapters,
    keywords,
    duration,
    count,
  }).map(randomizeVideoAnswers);
}

export function toCourseQuizFormat(quizTitle, questions = []) {
  return {
    title: quizTitle || 'Lesson Knowledge Check',
    description: 'Multiple-question knowledge check based on the learnings in this video.',
    passing_score: 70,
    questions: questions.map((q) => ({
      question_text: q.question,
      options: q.options.map((text, idx) => ({
        text,
        is_correct: idx === q.correctIndex,
      })),
      explanation: q.explanation || '',
      points: 1,
    })),
  };
}

// Reconstruct additions identically on fetch and submission, including for older stored lessons.
export function lessonQuizQuestions(lesson) {
  const original = lesson.quiz?.questions || [];
  if (original.length >= 10 || (!original.length && lesson.type !== 'video')) return original;
  const questions = [...original];
  const seen = new Set(original.map(q => q.question_text.trim().toLowerCase()));
  const candidates = buildDeterministicVideoQuiz({
    title: lesson.title,
    description: lesson.lesson_notes || '',
    count: 20,
  });
  const stableId = key => createHash('sha256').update(String(lesson._id) + ':' + key).digest('hex').slice(0, 24);
  for (const q of toCourseQuizFormat('', candidates).questions) {
    const key = q.question_text.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    questions.push({
      ...q,
      _id: stableId(key),
      options: q.options.map(option => ({ ...option, _id: stableId(key + ':' + option.text) })),
    });
    if (questions.length === 10) break;
  }
  return questions;
}
