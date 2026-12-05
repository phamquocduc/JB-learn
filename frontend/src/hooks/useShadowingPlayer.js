import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  createHtml5PlayerAdapter,
  createYouTubePlayerAdapter,
} from './playerAdapters';

/**
 * Unified Shadowing Player Hook backed by the Adapter Pattern
 * (YouTubePlayerAdapter vs Html5PlayerAdapter).
 */
export function useShadowingPlayer({
  mediaSource = 'youtube',
  youtubeId = '',
  _mediaFileUrl = '',
  segments = [],
  initialSegmentIndex = 0,
}) {
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 0.75, 1, 1.25
  const [isLooping, setIsLooping] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);
  const [mediaNode, setMediaNode] = useState(null);

  const isYouTube = mediaSource === 'youtube' || Boolean(youtubeId);
  const youtubeContainerId = useMemo(
    () => `youtube-player-${youtubeId || 'default'}`,
    [youtubeId]
  );

  const adapterRef = useRef(null);
  const snippetTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (snippetTimerRef.current) {
        clearInterval(snippetTimerRef.current);
        snippetTimerRef.current = null;
      }
    };
  }, []);

  const isLoopingRef = useRef(isLooping);
  useEffect(() => {
    isLoopingRef.current = isLooping;
  }, [isLooping]);

  const playbackSpeedRef = useRef(playbackSpeed);
  useEffect(() => {
    playbackSpeedRef.current = playbackSpeed;
  }, [playbackSpeed]);

  const segmentsRef = useRef(segments);
  useEffect(() => {
    segmentsRef.current = segments;
  }, [segments]);

  const initialSegmentIndexRef = useRef(initialSegmentIndex);
  useEffect(() => {
    initialSegmentIndexRef.current = initialSegmentIndex;
  }, [initialSegmentIndex]);

  const activeSegmentIndex = useMemo(() => {
    if (!segments || segments.length === 0) return -1;
    const idx = segments.findIndex(
      (s) => currentTime >= s.start - 0.05 && currentTime <= s.end + 0.1
    );
    if (idx !== -1) return idx;
    for (let i = segments.length - 1; i >= 0; i--) {
      if (currentTime >= segments[i].start) return i;
    }
    return 0;
  }, [segments, currentTime]);

  const activeSegment = segments[activeSegmentIndex] || null;
  const activeSegmentRef = useRef(activeSegment);
  useEffect(() => {
    activeSegmentRef.current = activeSegment;
  }, [activeSegment]);

  const handleAdapterTimeUpdate = useCallback((cur) => {
    setCurrentTime(cur);
    const seg = activeSegmentRef.current;
    if (isLoopingRef.current && seg && typeof seg.end === 'number') {
      if (cur >= seg.end) {
        adapterRef.current?.seekTo?.(seg.start, true);
        setCurrentTime(seg.start);
      }
    }
  }, []);

  useEffect(() => {
    const initIdx = initialSegmentIndexRef.current;
    const segs = segmentsRef.current;
    const initialTime =
      initIdx > 0 && segs[initIdx] ? segs[initIdx].start : null;

    const callbacks = {
      initialRate: playbackSpeedRef.current,
      initialTime,
      onReady: ({ duration: dur, startTime }) => {
        setIsReady(true);
        if (dur) setDuration(dur);
        if (startTime !== null && startTime > 0) {
          setCurrentTime(startTime);
        }
      },
      onPlayStateChange: (playing) => {
        setIsPlaying(playing);
      },
      onTimeUpdate: handleAdapterTimeUpdate,
      onError: (msg) => {
        setError(msg);
        setIsReady(false);
      },
    };

    let adapter = null;
    if (isYouTube && youtubeId) {
      adapter = createYouTubePlayerAdapter({
        ...callbacks,
        containerId: youtubeContainerId,
        youtubeId,
      });
    } else if (!isYouTube && mediaNode) {
      adapter = createHtml5PlayerAdapter({
        ...callbacks,
        mediaElement: mediaNode,
      });
    }

    adapterRef.current = adapter;

    return () => {
      adapter?.destroy?.();
      if (adapterRef.current === adapter) {
        adapterRef.current = null;
      }
    };
  }, [isYouTube, youtubeId, youtubeContainerId, mediaNode, handleAdapterTimeUpdate]);

  const play = useCallback(() => {
    adapterRef.current?.play?.();
  }, []);

  const pause = useCallback(() => {
    adapterRef.current?.pause?.();
  }, []);

  const togglePlay = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  const seekTo = useCallback((seconds, autoPlay = true) => {
    const target = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    setCurrentTime(target);
    adapterRef.current?.seekTo?.(target, autoPlay);
  }, []);

  const setSpeed = useCallback((speed) => {
    const validSpeed = Number(speed);
    setPlaybackSpeed(validSpeed);
    adapterRef.current?.setPlaybackRate?.(validSpeed);
  }, []);

  const toggleLoop = useCallback(() => {
    setIsLooping((prev) => !prev);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      adapterRef.current?.setMuted?.(next);
      return next;
    });
  }, []);

  const playSegmentSnippet = useCallback(
    (seg, onComplete) => {
      if (!seg) return;
      seekTo(seg.start, true);

      if (snippetTimerRef.current) {
        clearInterval(snippetTimerRef.current);
        snippetTimerRef.current = null;
      }

      snippetTimerRef.current = setInterval(() => {
        const cur = adapterRef.current?.getCurrentTime?.() || 0;
        if (cur >= seg.end) {
          if (snippetTimerRef.current) {
            clearInterval(snippetTimerRef.current);
            snippetTimerRef.current = null;
          }
          pause();
          if (onComplete) onComplete();
        }
      }, 80);
    },
    [seekTo, pause]
  );

  const setMediaRef = useCallback((node) => {
    setMediaNode(node);
  }, []);

  return {
    currentTime,
    duration,
    isPlaying,
    playbackSpeed,
    isLooping,
    isMuted,
    isReady,
    error,
    activeSegmentIndex,
    activeSegment,
    isYouTube,
    youtubeContainerId,
    setMediaRef,
    play,
    pause,
    togglePlay,
    seekTo,
    setSpeed,
    toggleLoop,
    setIsLooping,
    toggleMute,
    playSegmentSnippet,
    SUPPORTED_SPEEDS: [0.75, 1, 1.25],
  };
}

export default useShadowingPlayer;
