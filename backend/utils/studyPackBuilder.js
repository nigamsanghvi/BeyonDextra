function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatTimestamp(seconds = 0) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(rem)}` : `${pad(m)}:${pad(rem)}`;
}

function groupTranscriptParagraphs(segments = [], bucketSeconds = 30) {
  if (!Array.isArray(segments) || segments.length === 0) return [];
  const groups = [];
  let currentStart = segments[0].start || 0;
  let buffer = [];

  for (const seg of segments) {
    if (seg.start - currentStart >= bucketSeconds && buffer.length > 0) {
      groups.push({ timestamp: formatTimestamp(currentStart), start: currentStart, text: buffer.join(' ') });
      currentStart = seg.start;
      buffer = [seg.text];
    } else {
      buffer.push(seg.text);
    }
  }
  if (buffer.length > 0) {
    groups.push({ timestamp: formatTimestamp(currentStart), start: currentStart, text: buffer.join(' ') });
  }
  return groups;
}

export function buildOfflineStudyPack({
  courseTitle = 'BeyonDextra Course',
  moduleTitle = '',
  lessonTitle = 'Lesson',
  instructorName = 'Instructor',
  duration = '',
  videoUrl = '',
  lessonNotes = '',
  transcript = '',
  transcriptSegments = [],
  chapters = [],
  resources = [],
  quiz = null,
}) {
  const slug =
    lessonTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'lesson';

  const timedParagraphs = groupTranscriptParagraphs(transcriptSegments, 30);
  const baseVideoUrl = videoUrl ? videoUrl.split('&t=')[0].split('?t=')[0] : '';

  const timestampedTranscriptText =
    timedParagraphs.length > 0
      ? timedParagraphs.map((p) => `[${p.timestamp}] ${p.text}`).join('\n\n')
      : transcript || 'No spoken captions were provided for this YouTube video.';

  // Build plain-text (.txt) Study Pack
  const txtSections = [
    `BEYONDEXTRA OFFLINE STUDY PACK`,
    `==============================`,
    `Course: ${courseTitle}`,
    moduleTitle ? `Module: ${moduleTitle}` : '',
    `Lesson: ${lessonTitle}`,
    `Instructor: ${instructorName}`,
    duration ? `Duration: ${duration}` : '',
    videoUrl ? `YouTube Link: ${videoUrl}` : '',
    ``,
    `1. LESSON NOTES`,
    `---------------`,
    lessonNotes || 'No additional lesson notes.',
    ``,
    `2. CHAPTER TIMESTAMPS`,
    `---------------------`,
    chapters.length > 0
      ? chapters
          .map(
            (ch, idx) =>
              `${idx + 1}. [${formatTimestamp(ch.startSeconds)}] ${ch.title}${ch.duration ? ` (${ch.duration})` : ''}${
                baseVideoUrl ? ` — ${baseVideoUrl}&t=${ch.startSeconds}s` : ''
              }`
          )
          .join('\n')
      : 'No chapter markers listed for this video.',
    ``,
    `3. FULL YOUTUBE CAPTION TRANSCRIPT`,
    `----------------------------------`,
    timestampedTranscriptText,
    ``,
    `4. STUDY GUIDES & RESOURCES`,
    `---------------------------`,
    resources.length > 0
      ? resources
          .map(
            (r, idx) =>
              `[${idx + 1}] ${r.title} (${r.type || 'guide'})\n${r.description ? `${r.description}\n` : ''}${r.content || r.url || ''}`
          )
          .join('\n\n')
      : 'No extra study resources attached.',
  ].filter((line) => line !== undefined);

  const quizQuestions = quiz?.questions || [];
  if (quizQuestions.length > 0) {
    txtSections.push(
      ``,
      `5. PRACTICE KNOWLEDGE CHECK`,
      `---------------------------`,
      ...quizQuestions.map((q, idx) => {
        const opts = (q.options || [])
          .map((o, i) => `   ${String.fromCharCode(65 + i)}. ${o.text || o}`)
          .join('\n');
        return `Q${idx + 1}. ${q.question_text || q.question}\n${opts}`;
      }),
      ``,
      `ANSWER KEY`,
      `----------`,
      ...quizQuestions.map((q, idx) => {
        const options = q.options || [];
        const correctIdx =
          typeof q.correctIndex === 'number'
            ? q.correctIndex
            : options.findIndex((o) => o.is_correct);
        const letter = correctIdx >= 0 ? String.fromCharCode(65 + correctIdx) : '?';
        const ansText =
          correctIdx >= 0 ? options[correctIdx]?.text || options[correctIdx] || '' : '';
        return `Q${idx + 1}: ${letter}${ansText ? ` (${ansText})` : ''}${q.explanation ? ` — ${q.explanation}` : ''}`;
      })
    );
  }

  const txt = txtSections.join('\n');

  // Build accessible semantic HTML (.html) Study Pack
  const chaptersHtml =
    chapters.length > 0
      ? `<ol class="chapters">${chapters
          .map((ch) => {
            const ts = formatTimestamp(ch.startSeconds);
            const jumpUrl = baseVideoUrl ? `${baseVideoUrl}&t=${ch.startSeconds}s` : '';
            return `<li><span class="ts">${escapeHtml(ts)}</span> <strong>${escapeHtml(ch.title)}</strong>${
              ch.duration ? ` <span class="muted">(${escapeHtml(ch.duration)})</span>` : ''
            }${jumpUrl ? ` — <a href="${escapeHtml(jumpUrl)}" target="_blank" rel="noopener noreferrer">Open chapter on YouTube</a>` : ''}</li>`;
          })
          .join('')}</ol>`
      : `<p class="muted">No chapter markers were listed on this video.</p>`;

  const transcriptHtml =
    timedParagraphs.length > 0
      ? timedParagraphs
          .map((p) => {
            const jumpUrl = baseVideoUrl ? `${baseVideoUrl}&t=${p.start}s` : '';
            return `<p>${
              jumpUrl
                ? `<a class="ts" href="${escapeHtml(jumpUrl)}" target="_blank" rel="noopener noreferrer">[${escapeHtml(p.timestamp)}]</a>`
                : `<span class="ts">[${escapeHtml(p.timestamp)}]</span>`
            } ${escapeHtml(p.text)}</p>`;
          })
          .join('')
      : `<p>${escapeHtml(transcript || 'No spoken captions were provided for this YouTube video.')}</p>`;

  const resourcesHtml =
    resources.length > 0
      ? resources
          .map(
            (r) => `<article class="card">
              <h3>${escapeHtml(r.title)} <span class="badge">${escapeHtml(r.type || 'guide')}</span></h3>
              ${r.description ? `<p>${escapeHtml(r.description)}</p>` : ''}
              ${r.content ? `<pre>${escapeHtml(r.content)}</pre>` : ''}
              ${r.url ? `<p><a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.url)}</a></p>` : ''}
            </article>`
          )
          .join('')
      : `<p class="muted">No extra study resources attached.</p>`;

  const quizHtml =
    quizQuestions.length > 0
      ? `<section aria-labelledby="quiz-heading">
          <h2 id="quiz-heading">Practice Knowledge Check</h2>
          ${quizQuestions
            .map((q, idx) => {
              const opts = (q.options || [])
                .map((o, i) => `<li><strong>${String.fromCharCode(65 + i)}.</strong> ${escapeHtml(o.text || o)}</li>`)
                .join('');
              return `<div class="card"><h3>${idx + 1}. ${escapeHtml(q.question_text || q.question)}</h3><ul>${opts}</ul></div>`;
            })
            .join('')}
          <details class="card">
            <summary><strong>Show Answer Key & Explanations</strong></summary>
            <ol>
              ${quizQuestions
                .map((q) => {
                  const options = q.options || [];
                  const correctIdx =
                    typeof q.correctIndex === 'number'
                      ? q.correctIndex
                      : options.findIndex((o) => o.is_correct);
                  const letter = correctIdx >= 0 ? String.fromCharCode(65 + correctIdx) : '?';
                  const ansText = correctIdx >= 0 ? options[correctIdx]?.text || options[correctIdx] || '' : '';
                  return `<li><strong>${letter}</strong>${ansText ? `: ${escapeHtml(ansText)}` : ''}${
                    q.explanation ? ` — <span class="muted">${escapeHtml(q.explanation)}</span>` : ''
                  }</li>`;
                })
                .join('')}
            </ol>
          </details>
        </section>`
      : '';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(lessonTitle)} — BeyonDextra Offline Study Pack</title>
  <style>
    body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; line-height: 1.7; color: #0f172a; background: #f8fafc; margin: 0; padding: 24px; }
    main { max-width: 860px; margin: 0 auto; background: #ffffff; padding: 32px; border-radius: 16px; border: 1px solid #cbd5e1; }
    .skip { position: absolute; left: -9999px; }
    .skip:focus { position: static; display: inline-block; margin-bottom: 12px; padding: 8px 12px; background: #0f172a; color: #fff; }
    header { border-bottom: 2px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
    h1 { margin: 8px 0; font-size: 1.9rem; line-height: 1.25; }
    h2 { margin-top: 28px; color: #0f766e; border-bottom: 1px solid #e2e8f0; padding-bottom: 6px; }
    h3 { margin: 0 0 8px; font-size: 1.05rem; }
    .meta { display: flex; flex-wrap: wrap; gap: 12px; font-size: 0.92rem; color: #475569; margin-top: 8px; }
    .badge { display: inline-block; background: #ccfbf1; color: #115e59; padding: 2px 8px; border-radius: 999px; font-size: 0.8rem; font-weight: 600; }
    .ts { font-family: ui-monospace, monospace; background: #f1f5f9; color: #0f172a; padding: 2px 6px; border-radius: 4px; font-size: 0.85rem; text-decoration: none; }
    .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin-bottom: 12px; }
    pre { white-space: pre-wrap; background: #ffffff; padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.9rem; }
    .muted { color: #475569; }
    a { color: #0369a1; }
    @media print { body { background: #fff; padding: 0; } main { border: none; padding: 0; } }
  </style>
</head>
<body>
  <a class="skip" href="#study-content">Skip to study content</a>
  <main id="study-content">
    <header>
      <span class="badge">BeyonDextra Offline Study Pack</span>
      <h1>${escapeHtml(lessonTitle)}</h1>
      <p class="muted">${escapeHtml(courseTitle)}${moduleTitle ? ` • ${escapeHtml(moduleTitle)}` : ''}</p>
      <div class="meta">
        <span><strong>Instructor:</strong> ${escapeHtml(instructorName)}</span>
        ${duration ? `<span><strong>Duration:</strong> ${escapeHtml(duration)}</span>` : ''}
        ${videoUrl ? `<span><a href="${escapeHtml(videoUrl)}" target="_blank" rel="noopener noreferrer">Watch Video on YouTube</a></span>` : ''}
      </div>
    </header>

    <section aria-labelledby="notes-heading">
      <h2 id="notes-heading">Lesson Notes</h2>
      <p>${escapeHtml(lessonNotes || 'No written lesson notes available.')}</p>
    </section>

    <section aria-labelledby="chapters-heading">
      <h2 id="chapters-heading">Chapter Timestamps</h2>
      ${chaptersHtml}
    </section>

    <section aria-labelledby="transcript-heading">
      <h2 id="transcript-heading">Full YouTube Caption Transcript</h2>
      ${transcriptHtml}
    </section>

    <section aria-labelledby="resources-heading">
      <h2 id="resources-heading">Study Guides &amp; Resources</h2>
      ${resourcesHtml}
    </section>

    ${quizHtml}
  </main>
</body>
</html>`;

  return {
    filenameBase: `${slug}-study-pack`,
    transcriptFilename: `${slug}-transcript.txt`,
    transcript: timestampedTranscriptText,
    txt,
    html,
    hasCaptions: transcriptSegments.length > 0 || Boolean(transcript),
    chapterCount: chapters.length,
  };
}
