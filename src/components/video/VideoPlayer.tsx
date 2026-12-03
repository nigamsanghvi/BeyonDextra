import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { HandMetal } from 'lucide-react';
import { SignLanguageAvatar3D } from '@/components/video/SignLanguageAvatar3D';

interface VideoPlayerProps {
  src?: string;
  poster?: string;
  title: string;
  signLanguageSrc?: string;
  transcript?: string;
  lessonNotes?: string;
  durationSeconds?: number;
  onProgress?: (seconds: number) => void;
  onComplete?: () => void;
  initialTime?: number;
}

interface YouTubePlayer {
  getCurrentTime(): number;
  getPlaybackRate(): number;
  getPlayerState(): number;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  destroy(): void;
}

interface YouTubeAPI {
  Player: new (frame: HTMLIFrameElement, options: {
    events: {
      onReady: (event: { target: YouTubePlayer }) => void;
      onStateChange: (event: { data: number; target: YouTubePlayer }) => void;
      onError: () => void;
    };
  }) => YouTubePlayer;
}

let youtubeAPI: Promise<YouTubeAPI> | undefined;

function loadYouTubeAPI() {
  const browser = window as Window & {
    YT?: YouTubeAPI;
    onYouTubeIframeAPIReady?: () => void;
  };
  if (browser.YT?.Player) return Promise.resolve(browser.YT);
  if (!youtubeAPI) {
    youtubeAPI = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      const timeout = window.setTimeout(fail, 15000);
      function fail() {
        window.clearTimeout(timeout);
        script.remove();
        reject(new Error('Could not connect to the YouTube player'));
      }
      browser.onYouTubeIframeAPIReady = () => {
        window.clearTimeout(timeout);
        if (browser.YT?.Player) resolve(browser.YT);
        else fail();
      };
      script.onerror = fail;
      document.head.append(script);
    });
    void youtubeAPI.catch(() => { youtubeAPI = undefined; });
  }
  return youtubeAPI;
}

function getYouTubeId(url?: string) {
  return url?.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/)?.[1];
}

function resolveMediaUrl(url?: string): string | undefined {
  if (!url) return undefined;
  if (url.startsWith('/uploads/') || url.startsWith('/static/')) {
    const apiBase = import.meta.env.VITE_API_URL || `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:5000/api`;
    return `${apiBase.replace(/\/api\/?$/, '')}${url}`;
  }
  return url;
}

function getYouTubeTimeBounds(url?: string): { startSeconds: number; endSeconds: number } {
  if (!url) return { startSeconds: 0, endSeconds: 0 };
  try {
    const parsed = new URL(url, 'https://youtube.com');
    const tParam = parsed.searchParams.get('t') || parsed.searchParams.get('start') || '';
    const endParam = parsed.searchParams.get('end') || '';
    const startSeconds = Number(tParam.replace(/s$/i, '')) || 0;
    const endSeconds = Number(endParam.replace(/s$/i, '')) || 0;
    return { startSeconds, endSeconds };
  } catch {
    return { startSeconds: 0, endSeconds: 0 };
  }
}

export function VideoPlayer(props: VideoPlayerProps) {
  return <LessonVideo key={props.src} {...props} />;
}

function LessonVideo({
  src,
  poster,
  title,
  signLanguageSrc,
  transcript = '',
  lessonNotes = '',
  durationSeconds = 0,
  onProgress,
  onComplete,
  initialTime = 0,
}: VideoPlayerProps) {
  const mainVideo = useRef<HTMLVideoElement>(null);
  const interpreter = useRef<HTMLVideoElement>(null);
  const youtubeContainer = useRef<HTMLDivElement>(null);
  const youtubePlayer = useRef<YouTubePlayer | null>(null);
  const [showInterpreter, setShowInterpreter] = useState(false);
  const [interpreterSize, setInterpreterSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [interpreterPaused, setInterpreterPaused] = useState(false);
  const [showSignAvatar3D, setShowSignAvatar3D] = useState(false);
  const resolvedSrc = resolveMediaUrl(src);
  const resolvedSignSrc = resolveMediaUrl(signLanguageSrc);
  const [currentTime, setCurrentTime] = useState(initialTime);
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [interpreterFailed, setInterpreterFailed] = useState(false);
  const [pipError, setPipError] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [trackingFailed, setTrackingFailed] = useState(false);
  const youtubeId = getYouTubeId(resolvedSrc);
  const { startSeconds, endSeconds } = getYouTubeTimeBounds(resolvedSrc);
  const handlers = useRef({ onProgress, onComplete, initialTime });
  useEffect(() => {
    handlers.current = { onProgress, onComplete, initialTime };
  }, [onProgress, onComplete, initialTime]);

  function syncInterpreter(time: number, rate: number, playing: boolean) {
    const track = interpreter.current;
    if (!track || !Number.isFinite(track.duration)) return;
    const position = Math.min(time, track.duration);
    if (Math.abs(track.currentTime - position) > 0.35) track.currentTime = position;
    track.playbackRate = rate;
    if (playing && position < track.duration) {
      if (track.paused) void track.play().catch(() => {});
    } else {
      track.pause();
    }
  }

  function syncNative(playing?: boolean) {
    const video = mainVideo.current;
    if (video) {
      const isPlay = playing ?? !video.paused;
      setIsVideoPlaying(isPlay);
      setCurrentTime(video.currentTime);
      syncInterpreter(video.currentTime, video.playbackRate, isPlay);
    }
  }

  function syncYouTube(player: YouTubePlayer) {
    const time = player.getCurrentTime();
    const isPlay = player.getPlayerState() === 1;
    setIsVideoPlaying(isPlay);
    setCurrentTime(time);
    syncInterpreter(time, player.getPlaybackRate(), isPlay);
    if (time > 0) handlers.current.onProgress?.(Math.floor(time));
  }

  useEffect(() => {
    if (!youtubeId || !youtubeContainer.current) return;
    const container = youtubeContainer.current;
    const frame = document.createElement('iframe');
    const startParam = startSeconds > 0 ? `&start=${Math.floor(startSeconds)}` : '';
    const endParam = endSeconds > startSeconds ? `&end=${Math.floor(endSeconds)}` : '';
    frame.src = `https://www.youtube.com/embed/${youtubeId}?rel=0&cc_load_policy=1&enablejsapi=1${startParam}${endParam}&origin=${encodeURIComponent(window.location.origin)}`;
    frame.title = title;
    frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
    frame.allowFullscreen = true;
    frame.className = 'h-full w-full';
    container.append(frame);

    let active = true;
    let player: YouTubePlayer | undefined;
    let timer: number | undefined;
    loadYouTubeAPI().then((api) => {
      if (!active) return;
      player = new api.Player(frame, {
        events: {
          onReady: ({ target }) => {
            if (!active) return;
            youtubePlayer.current = target;
            const seekTarget = handlers.current.initialTime > startSeconds ? handlers.current.initialTime : startSeconds;
            if (seekTarget > 0) target.seekTo(seekTarget, true);
            timer = window.setInterval(() => {
              if (target.getPlayerState() === 1) syncYouTube(target);
            }, 500);
          },
          onStateChange: ({ data, target }) => {
            if (!active) return;
            syncYouTube(target);
            if (data === 0) handlers.current.onComplete?.();
          },
          onError: () => { if (active) setVideoFailed(true); },
        },
      });
    }).catch(() => { if (active) setTrackingFailed(true); });

    return () => {
      active = false;
      window.clearInterval(timer);
      youtubePlayer.current = null;
      player?.destroy();
      frame.remove();
    };
  }, [youtubeId, title]);

  if (!src) return <p role="status">This lesson has no video. You can use the lesson materials below.</p>;

  return (
    <section aria-label={`Video: ${title}`}>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-black">
        {youtubeId ? (
          <div ref={youtubeContainer} className="h-full w-full" />
        ) : (
          <video
            ref={mainVideo}
            src={resolvedSrc}
            poster={poster}
            aria-label={title}
            className="h-full w-full"
            controls
            playsInline
            preload="metadata"
            onLoadedMetadata={(event) => {
              if (initialTime > 0) event.currentTarget.currentTime = initialTime;
            }}
            onTimeUpdate={(event) => {
              syncNative();
              onProgress?.(Math.floor(event.currentTarget.currentTime));
            }}
            onPlay={() => syncNative(true)}
            onPause={() => syncNative(false)}
            onWaiting={() => syncNative(false)}
            onPlaying={() => syncNative(true)}
            onSeeked={() => syncNative()}
            onRateChange={() => syncNative()}
            onEnded={() => { syncNative(false); onComplete?.(); }}
            onError={() => setVideoFailed(true)}
          />
        )}
        {resolvedSignSrc && showInterpreter && !interpreterFailed && (
          <div
            className={`absolute right-2 top-2 z-20 rounded-md border-2 border-primary bg-black overflow-hidden transition-all ${
              interpreterSize === 'sm' ? 'w-1/4' : interpreterSize === 'lg' ? 'w-1/2' : 'w-1/3'
            }`}
          >
            <div className="absolute top-1 right-1 z-10 flex gap-1">
              <button
                type="button"
                onClick={() => {
                  const track = interpreter.current;
                  if (!track) return;
                  if (track.paused) {
                    void track.play().catch(() => {});
                    setInterpreterPaused(false);
                  } else {
                    track.pause();
                    setInterpreterPaused(true);
                  }
                }}
                className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px]"
                aria-label={interpreterPaused ? 'Play sign language video' : 'Pause sign language video'}
              >
                {interpreterPaused ? 'Play' : 'Pause'}
              </button>
              <button
                type="button"
                onClick={() => setInterpreterSize((s) => (s === 'sm' ? 'md' : s === 'md' ? 'lg' : 'sm'))}
                className="px-1.5 py-0.5 rounded bg-black/75 text-white text-[10px] uppercase"
                aria-label="Resize sign language video"
              >
                {interpreterSize}
              </button>
            </div>
            <video
              ref={interpreter}
              src={resolvedSignSrc}
              aria-label="Sign language interpretation"
              className="w-full h-full object-cover"
              muted
              playsInline
              onLoadedMetadata={() => {
                if (youtubePlayer.current) syncYouTube(youtubePlayer.current);
                else syncNative();
              }}
              onError={() => setInterpreterFailed(true)}
            />
          </div>
        )}
        {showSignAvatar3D && (
          <div className="hidden sm:block sm:absolute sm:right-3 sm:top-3 sm:w-72 z-20">
            <SignLanguageAvatar3D
              title={title}
              transcript={transcript}
              lessonNotes={lessonNotes}
              currentTime={currentTime}
              durationSeconds={durationSeconds}
              isPlaying={isVideoPlaying}
              onClose={() => setShowSignAvatar3D(false)}
            />
          </div>
        )}
      </div>
      {showSignAvatar3D && (
        <div className="sm:hidden mt-3">
          <SignLanguageAvatar3D
            title={title}
            transcript={transcript}
            lessonNotes={lessonNotes}
            currentTime={currentTime}
            durationSeconds={durationSeconds}
            isPlaying={isVideoPlaying}
            onClose={() => setShowSignAvatar3D(false)}
          />
        </div>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={showSignAvatar3D ? 'default' : 'outline'}
          size="sm"
          aria-pressed={showSignAvatar3D}
          onClick={() => setShowSignAvatar3D((v) => !v)}
          className="gap-2"
        >
          <HandMetal className="w-4 h-4" />
          {showSignAvatar3D ? 'Hide 3D Sign Avatar (PiP)' : '3D Sign Avatar (PiP)'}
        </Button>
        {resolvedSignSrc && !trackingFailed && !interpreterFailed && !videoFailed && (
          <Button variant="outline" size="sm" aria-pressed={showInterpreter} onClick={() => setShowInterpreter(!showInterpreter)}>
            Sign language interpreter
          </Button>
        )}
        {showInterpreter && resolvedSignSrc && !interpreterFailed && document.pictureInPictureEnabled && (
          <Button variant="outline" size="sm" onClick={async () => {
            try {
              const track = interpreter.current;
              if (!track) return;
              if (document.pictureInPictureElement === track) await document.exitPictureInPicture();
              else await track.requestPictureInPicture();
              setPipError(false);
            } catch {
              setPipError(true);
            }
          }}>Toggle interpreter picture-in-picture</Button>
        )}
      </div>
      {pipError && <p role="status">Picture-in-picture is unavailable. The interpreter is visible over the lesson.</p>}
      {interpreterFailed && <p role="status">The sign language track could not be loaded.</p>}
      {videoFailed && <p role="status">The lesson video could not be played. Lesson materials are available below.</p>}
      {trackingFailed && <p role="status">Automatic progress and interpreter sync are unavailable. You can mark the lesson complete manually.</p>}
      {youtubeId && (videoFailed || trackingFailed) && (
        <a className="underline" href={`https://www.youtube.com/watch?v=${youtubeId}`} target="_blank" rel="noreferrer">Watch on YouTube</a>
      )}
    </section>
  );
}
