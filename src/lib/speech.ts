const LANG_LOCALE_MAP: Record<string, string> = {
  en: 'en-US',
  hi: 'hi-IN',
  es: 'es-ES',
  fr: 'fr-FR',
  de: 'de-DE',
  ta: 'ta-IN',
  te: 'te-IN',
  bn: 'bn-IN',
  mr: 'mr-IN',
  gu: 'gu-IN',
  ar: 'ar-SA',
  zh: 'zh-CN',
  ja: 'ja-JP',
};

export function resolveSpeechLocale(lang?: string): string {
  const raw = (lang || (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'en-US').trim();
  if (!raw) return 'en-US';
  if (raw.includes('-')) return raw;
  return LANG_LOCALE_MAP[raw.toLowerCase()] || 'en-US';
}

export function cleanTextForSpeech(text: string): string {
  return String(text || '')
    .replace(/```[\s\S]*?```/g, ' code snippet. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_~>|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function chunkSpeechText(text: string, maxLen = 180): string[] {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return [];
  const sentences = cleaned.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (sentence.length > maxLen) {
      if (current) {
        chunks.push(current.trim());
        current = '';
      }
      const words = sentence.split(/\s+/);
      let part = '';
      for (const w of words) {
        if ((part + ' ' + w).trim().length > maxLen) {
          if (part) chunks.push(part.trim());
          part = w;
        } else {
          part = (part + ' ' + w).trim();
        }
      }
      if (part) chunks.push(part.trim());
      continue;
    }

    if ((current + ' ' + sentence).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = sentence;
    } else {
      current = (current + ' ' + sentence).trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks;
}

let activeSpeechToken = 0;

function pickBestVoice(locale: string): SpeechSynthesisVoice | undefined {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return undefined;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return undefined;
  const baseLang = locale.split('-')[0].toLowerCase();
  const matching = voices.filter((v) => v.lang.toLowerCase().startsWith(baseLang));
  const pool = matching.length > 0 ? matching : voices;
  return (
    pool.find((v) => /natural|google|microsoft|neural/i.test(v.name)) ||
    pool.find((v) => v.localService) ||
    pool[0]
  );
}

let pendingAsyncResolve: ((completed: boolean) => void) | null = null;

export function stopSpeechSynthesis(): void {
  activeSpeechToken += 1;
  if (pendingAsyncResolve) {
    const resolve = pendingAsyncResolve;
    pendingAsyncResolve = null;
    resolve(false);
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakTextChunked(
  text: string,
  options: {
    rate?: number;
    pitch?: number;
    locale?: string;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    options.onError?.();
    return false;
  }

  const chunks = chunkSpeechText(text);
  if (chunks.length === 0) {
    options.onEnd?.();
    return false;
  }

  const token = ++activeSpeechToken;
  const synth = window.speechSynthesis;
  synth.cancel();
  try {
    if (synth.paused) synth.resume();
  } catch {
    // ignore
  }

  const locale = resolveSpeechLocale(options.locale);
  const startPlayback = () => {
    if (token !== activeSpeechToken) return;
    const voice = pickBestVoice(locale);
    let idx = 0;
    options.onStart?.();

    const speakNext = () => {
      if (token !== activeSpeechToken) return;
      if (idx >= chunks.length) {
        options.onEnd?.();
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[idx]);
      utterance.lang = voice?.lang || locale;
      if (voice) utterance.voice = voice;
      utterance.rate = options.rate ?? 1.0;
      utterance.pitch = options.pitch ?? 1.0;

      utterance.onend = () => {
        idx += 1;
        speakNext();
      };
      utterance.onerror = (ev) => {
        if (ev.error === 'interrupted' || ev.error === 'canceled') return;
        if (token === activeSpeechToken) options.onError?.();
      };
      synth.speak(utterance);
    };

    speakNext();
  };

  // Chrome loads voices asynchronously on first call
  if (synth.getVoices().length === 0) {
    let started = false;
    const onVoices = () => {
      if (started) return;
      started = true;
      synth.removeEventListener?.('voiceschanged', onVoices);
      startPlayback();
    };
    synth.addEventListener?.('voiceschanged', onVoices);
    window.setTimeout(() => {
      if (!started) {
        started = true;
        synth.removeEventListener?.('voiceschanged', onVoices);
        startPlayback();
      }
    }, 180);
  } else {
    startPlayback();
  }

  return true;
}

export function speakTextAsync(
  text: string,
  options: {
    rate?: number;
    pitch?: number;
    locale?: string;
    onStart?: () => void;
  } = {}
): Promise<boolean> {
  if (pendingAsyncResolve) {
    const prev = pendingAsyncResolve;
    pendingAsyncResolve = null;
    prev(false);
  }
  return new Promise((resolve) => {
    pendingAsyncResolve = resolve;
    const finish = (ok: boolean) => {
      if (pendingAsyncResolve === resolve) {
        pendingAsyncResolve = null;
      }
      resolve(ok);
    };
    const started = speakTextChunked(text, {
      ...options,
      onEnd: () => finish(true),
      onError: () => finish(false),
    });
    if (!started) finish(false);
  });
}
