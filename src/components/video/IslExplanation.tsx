import { useState } from 'react';

// Public ISL lessons are topic companions with their own timelines.
const companions: Record<string, { id: string; title: string }> = {
  rfscVS0vtbw: { id: 'VsnFbywWAcI', title: 'Python worked example: a student grade calculator' },
  mU6anWqZJcc: { id: 'nlL-2A1E5PI', title: 'Learn HTML in Indian Sign Language' },
};

export function hasIslCompanion(id?: string) {
  return Boolean(id && companions[id]);
}

export function IslExplanation({ videoId, text }: { videoId?: string; text?: string }) {
  const companion = companions[videoId ?? ''];
  const key = import.meta.env.VITE_SIGNISL_WIDGET_KEY as string | undefined;
  const [lessonTextMode, setLessonTextMode] = useState(!companion);
  if (lessonTextMode && key && text?.trim()) {
    // Isolate the vendor script from the signed-in app and its session storage.
    const escape = (value: string) => value.replace(/[&<>"']/g, c =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
    const document = `<!doctype html><html lang="en"><meta charset="utf-8"><body style="font:16px/1.6 system-ui"><p>${escape(text)}</p><script src="https://cdn.signisl.in/widget.js" data-key="${escape(key)}" data-lang="en" data-position="bottom-right"></script></body></html>`;
    return <section aria-label="ISL translation of lesson text">
      <p>Use the ISL avatar to sign the written lesson material.</p>
      <iframe className="w-full h-96 border rounded" title="Lesson text with Indian Sign Language avatar" sandbox="allow-scripts" srcDoc={document} />
      {companion && <button className="underline" onClick={() => setLessonTextMode(false)}>Watch signed topic example</button>}
    </section>;
  }
  if (!companion) return <p role="status">An Indian Sign Language explanation is unavailable for this video.</p>;
  return <section className="mt-3 space-y-2" aria-label="Indian Sign Language topic explanation">
    <h3 className="font-semibold">{companion.title}</h3>
    <p>Related topic explained in ISL by Inclusive Mentoring Academy. This video has its own playback controls.</p>
    <iframe title={companion.title} className="aspect-video w-full rounded-lg" allowFullScreen
      src={`https://www.youtube-nocookie.com/embed/${companion.id}`} />
    <a className="underline" href={`https://www.youtube.com/watch?v=${companion.id}`} target="_blank" rel="noreferrer">Open signed example on YouTube</a>
    {key && text?.trim() && <button className="ml-3 underline" onClick={() => setLessonTextMode(true)}>Sign lesson text</button>}
  </section>;
}
