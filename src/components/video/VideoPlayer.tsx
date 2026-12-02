import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  HandMetal,
  AlertCircle,
} from 'lucide-react';

interface VideoPlayerProps {
  src?: string;
  poster?: string;
  title: string;
  signLanguageSrc?: string;
  hasSignLanguage?: boolean;
  onProgress?: (seconds: number) => void;
  onComplete?: () => void;
  initialTime?: number;
}

const DEFAULT_FALLBACK_MP4 = 'https://www.w3schools.com/html/mov_bbb.mp4';
const DEFAULT_SIGN_MP4 = 'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4';

function getYouTubeId(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : null;
}

export function VideoPlayer({
  src,
  poster,
  title,
  signLanguageSrc = DEFAULT_SIGN_MP4,
  hasSignLanguage = true,
  onProgress,
  onComplete,
  initialTime = 0,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const signVideoRef = useRef<HTMLVideoElement>(null);

  const [activeSrc, setActiveSrc] = useState<string | undefined>(src);
  const [activeSignSrc, setActiveSignSrc] = useState<string>(signLanguageSrc || DEFAULT_SIGN_MP4);
  const [videoError, setVideoError] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [showSignLanguage, setShowSignLanguage] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const hideControlsTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setActiveSrc(src);
    setActiveSignSrc(signLanguageSrc || DEFAULT_SIGN_MP4);
    setVideoError(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [src, signLanguageSrc]);

  useEffect(() => {
    if (videoRef.current && initialTime > 0) {
      videoRef.current.currentTime = initialTime;
    }
  }, [initialTime, activeSrc]);

  useEffect(() => {
    if (signVideoRef.current && videoRef.current) {
      if (isPlaying && showSignLanguage) {
        signVideoRef.current.currentTime =
          signVideoRef.current.duration > 0
            ? videoRef.current.currentTime % signVideoRef.current.duration
            : 0;
        signVideoRef.current.play().catch(() => {});
      } else {
        signVideoRef.current.pause();
      }
    }
  }, [isPlaying, showSignLanguage]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      onProgress?.(Math.floor(video.currentTime));

      if (signVideoRef.current && showSignLanguage && signVideoRef.current.duration > 0) {
        const expected = video.currentTime % signVideoRef.current.duration;
        if (Math.abs(signVideoRef.current.currentTime - expected) > 0.75) {
          signVideoRef.current.currentTime = expected;
        }
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration || 0);
      setVideoError(false);
    };

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);

    const handleEnded = () => {
      setIsPlaying(false);
      onComplete?.();
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', handleEnded);
    };
  }, [onProgress, onComplete, showSignLanguage, activeSrc]);

  const handleVideoError = () => {
    if (activeSrc !== DEFAULT_FALLBACK_MP4) {
      setActiveSrc(DEFAULT_FALLBACK_MP4);
    } else {
      setVideoError(true);
    }
  };

  const togglePlay = () => {
    if (!videoRef.current) return;

    if (!videoRef.current.paused) {
      videoRef.current.pause();
      if (signVideoRef.current) signVideoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
      if (signVideoRef.current && showSignLanguage) {
        signVideoRef.current.play().catch(() => {});
      }
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const seek = (seconds: number) => {
    if (!videoRef.current) return;
    const newTime = Math.max(0, Math.min(duration || videoRef.current.duration || 0, currentTime + seconds));
    videoRef.current.currentTime = newTime;
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!videoRef.current) return;
    const time = parseFloat(e.target.value);
    videoRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const handleSpeedChange = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    if (signVideoRef.current) signVideoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!isFullscreen) {
      await containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const formatTime = (seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (hideControlsTimeout.current) {
      clearTimeout(hideControlsTimeout.current);
    }
    hideControlsTimeout.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  if (!activeSrc) {
    return (
      <div
        ref={containerRef}
        className="relative aspect-video bg-foreground rounded-xl overflow-hidden group shadow-lg"
        role="region"
        aria-label={`Video: ${title}`}
      >
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary/20 to-accent/20">
          <div className="text-center text-background">
            <Play className="w-16 h-16 mx-auto mb-4 opacity-80" />
            <p className="text-lg font-medium">Video Player</p>
            <p className="text-sm opacity-70">{title}</p>
          </div>
        </div>
      </div>
    );
  }

  const youtubeId = getYouTubeId(activeSrc);
  if (youtubeId) {
    return (
      <div
        ref={containerRef}
        className="relative aspect-video bg-black rounded-xl overflow-hidden shadow-xl"
        role="region"
        aria-label={`Video: ${title}`}
      >
        <iframe
          src={`https://www.youtube.com/embed/${youtubeId}?rel=0&cc_load_policy=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full"
        />

        {hasSignLanguage && (
          <button
            onClick={() => setShowSignLanguage(!showSignLanguage)}
            className={`absolute top-3 left-3 z-30 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors shadow-lg ${
              showSignLanguage
                ? 'bg-primary text-primary-foreground'
                : 'bg-black/75 hover:bg-black/90 text-white'
            }`}
            title="Toggle Sign Language Interpreter Overlay"
            aria-label="Toggle Sign Language Interpreter Video"
          >
            <HandMetal className="w-3.5 h-3.5" />
            <span>Sign Language PiP</span>
          </button>
        )}

        {showSignLanguage && hasSignLanguage && (
          <div
            className="absolute top-12 left-3 z-30 w-36 sm:w-48 aspect-video bg-black/90 rounded-xl overflow-hidden border-2 border-primary shadow-2xl"
            aria-label="Sign Language Interpretation Video Track"
          >
            <video
              src={activeSignSrc}
              autoPlay
              muted
              loop
              playsInline
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative aspect-video bg-black rounded-xl overflow-hidden group shadow-xl"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
      role="region"
      aria-label={`Video: ${title}`}
    >
      <video
        ref={videoRef}
        src={activeSrc}
        poster={poster}
        playsInline
        preload="metadata"
        onError={handleVideoError}
        className="w-full h-full object-contain cursor-pointer"
        onClick={togglePlay}
      />

      {videoError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 text-white p-6 text-center z-30">
          <AlertCircle className="w-10 h-10 text-destructive mb-3" />
          <p className="font-semibold mb-1">Unable to load video stream</p>
          <p className="text-sm text-white/70">Please check your internet connection and try refreshing.</p>
        </div>
      )}

      {/* Synchronized Sign Language Picture-in-Picture (PiP) Overlay */}
      {showSignLanguage && hasSignLanguage && (
        <div
          className="absolute top-4 right-4 z-30 w-36 sm:w-52 aspect-video bg-black/90 rounded-xl overflow-hidden border-2 border-primary shadow-2xl transition-all"
          aria-label="Sign Language Interpretation Video Track"
        >
          <div className="absolute top-1 left-2 z-10 flex items-center gap-1 bg-black/70 px-1.5 py-0.5 rounded text-[10px] text-white font-medium">
            <HandMetal className="w-3 h-3 text-secondary" />
            Sign Language
          </div>
          <video
            ref={signVideoRef}
            src={activeSignSrc}
            muted
            loop
            playsInline
            onError={() => {
              if (activeSignSrc !== DEFAULT_SIGN_MP4) setActiveSignSrc(DEFAULT_SIGN_MP4);
            }}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {/* Controls Overlay */}
      <div
        className={`absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-4 transition-opacity duration-300 z-20 ${
          showControls ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="mb-3">
          <input
            type="range"
            min="0"
            max={duration || 100}
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1 bg-white/30 rounded-full appearance-none cursor-pointer accent-primary"
            aria-label="Video progress"
          />
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button
              onClick={togglePlay}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              aria-label={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button
              onClick={() => seek(-10)}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              aria-label="Rewind 10 seconds"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              onClick={() => seek(10)}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              aria-label="Forward 10 seconds"
            >
              <SkipForward className="w-5 h-5" />
            </button>
            <button
              onClick={toggleMute}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </button>
            <span className="text-white text-xs sm:text-sm ml-2 font-mono">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSignLanguage(!showSignLanguage)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                showSignLanguage
                  ? 'bg-primary text-primary-foreground shadow-md'
                  : 'bg-white/10 hover:bg-white/20 text-white'
              }`}
              title="Toggle Sign Language Interpreter Overlay"
              aria-label="Toggle Sign Language Interpreter Video"
            >
              <HandMetal className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Language</span>
            </button>

            <select
              value={playbackSpeed}
              onChange={(e) => handleSpeedChange(parseFloat(e.target.value))}
              className="bg-black/60 text-white text-xs border border-white/30 rounded px-2 py-1 cursor-pointer"
              aria-label="Playback speed"
            >
              <option value={0.5} className="text-black">0.5x</option>
              <option value={0.75} className="text-black">0.75x</option>
              <option value={1} className="text-black">1x</option>
              <option value={1.25} className="text-black">1.25x</option>
              <option value={1.5} className="text-black">1.5x</option>
              <option value={2} className="text-black">2x</option>
            </select>

            <button
              onClick={toggleFullscreen}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors text-white"
              aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Big Play button overlay when paused */}
      {!isPlaying && !videoError && (
        <button
          onClick={togglePlay}
          className="absolute inset-0 z-10 flex items-center justify-center bg-black/40 transition-opacity"
          aria-label="Play video"
        >
          <div className="p-4 rounded-full bg-primary text-primary-foreground shadow-xl hover:scale-110 transition-transform">
            <Play className="w-12 h-12 ml-1" />
          </div>
        </button>
      )}
    </div>
  );
}
