import i18n from '../i18n';

let ytApiPromise = null;

function ensureYouTubeIframeApi() {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (!ytApiPromise) {
    ytApiPromise = new Promise((resolve, reject) => {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.onerror = () => {
        ytApiPromise = null;
        reject(new Error(i18n.t('shadowing:player.youtubeApiLoadError')));
      };
      const firstScriptTag = document.getElementsByTagName('script')[0];
      if (firstScriptTag?.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
      } else {
        document.head.appendChild(tag);
      }

      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        resolve(window.YT);
      };
    });
  }
  return ytApiPromise;
}

/**
 * YouTube IFrame API Adapter conforming to the unified Shadowing Player interface.
 */
export function createYouTubePlayerAdapter({
  containerId,
  youtubeId,
  initialRate = 1,
  initialTime = null,
  onReady,
  onPlayStateChange,
  onTimeUpdate,
  onError,
}) {
  let ytPlayer = null;
  let pollTimer = null;
  let destroyed = false;

  const stopPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = null;
    }
  };

  const startPolling = () => {
    stopPolling();
    pollTimer = setInterval(() => {
      if (!ytPlayer?.getCurrentTime) return;
      try {
        onTimeUpdate?.(ytPlayer.getCurrentTime());
      } catch {
        // ignore player read errors during unmount
      }
    }, 100);
  };

  ensureYouTubeIframeApi()
    .then((YT) => {
      if (destroyed || !YT?.Player) return;
      try {
        ytPlayer = new YT.Player(containerId, {
          videoId: youtubeId,
          playerVars: {
            autoplay: 0,
            controls: 1,
            modestbranding: 1,
            rel: 0,
            fs: 1,
            playsinline: 1,
            enablejsapi: 1,
          },
          events: {
            onReady: (event) => {
              if (destroyed) return;
              const dur = event.target.getDuration();
              event.target.setPlaybackRate(initialRate);
              if (initialTime !== null && initialTime > 0) {
                event.target.seekTo(initialTime, true);
              }
              onReady?.({ duration: dur || 0, startTime: initialTime });
            },
            onStateChange: (event) => {
              if (destroyed) return;
              if (event.data === 1) {
                onPlayStateChange?.(true);
                startPolling();
              } else if (event.data === 2 || event.data === 0) {
                onPlayStateChange?.(false);
                stopPolling();
              }
            },
            onError: (event) => {
              if (destroyed) return;
              onError?.(
                i18n.t('shadowing:player.youtubeError', { code: event.data })
              );
            },
          },
        });
      } catch {
        // Player creation fallback
      }
    })
    .catch((err) => {
      if (!destroyed) {
        onError?.(err.message);
      }
    });

  return {
    play() {
      ytPlayer?.playVideo?.();
    },
    pause() {
      ytPlayer?.pauseVideo?.();
    },
    seekTo(seconds, autoPlay = true) {
      ytPlayer?.seekTo?.(seconds, true);
      if (autoPlay) ytPlayer?.playVideo?.();
    },
    setPlaybackRate(rate) {
      ytPlayer?.setPlaybackRate?.(rate);
    },
    setMuted(muted) {
      if (muted) ytPlayer?.mute?.();
      else ytPlayer?.unMute?.();
    },
    getCurrentTime() {
      try {
        return ytPlayer?.getCurrentTime?.() || 0;
      } catch {
        return 0;
      }
    },
    destroy() {
      destroyed = true;
      stopPolling();
      try {
        ytPlayer?.destroy?.();
      } catch {
        // ignore
      }
      ytPlayer = null;
    },
  };
}

/**
 * Native HTML5 <video>/<audio> Adapter conforming to the unified Shadowing Player interface.
 */
export function createHtml5PlayerAdapter({
  mediaElement,
  initialRate = 1,
  initialTime = null,
  onReady,
  onPlayStateChange,
  onTimeUpdate,
}) {
  if (!mediaElement) {
    return null;
  }

  const handleTimeUpdate = () => {
    onTimeUpdate?.(mediaElement.currentTime);
  };

  const handleLoadedMetadata = () => {
    mediaElement.playbackRate = initialRate;
    if (initialTime !== null && initialTime > 0) {
      mediaElement.currentTime = initialTime;
    }
    onReady?.({
      duration: mediaElement.duration || 0,
      startTime: initialTime,
    });
  };

  const handlePlay = () => onPlayStateChange?.(true);
  const handlePause = () => onPlayStateChange?.(false);

  mediaElement.addEventListener('timeupdate', handleTimeUpdate);
  mediaElement.addEventListener('loadedmetadata', handleLoadedMetadata);
  mediaElement.addEventListener('play', handlePlay);
  mediaElement.addEventListener('pause', handlePause);

  return {
    play() {
      mediaElement.play?.();
    },
    pause() {
      mediaElement.pause?.();
    },
    seekTo(seconds, autoPlay = true) {
      mediaElement.currentTime = seconds;
      if (autoPlay) mediaElement.play?.();
    },
    setPlaybackRate(rate) {
      mediaElement.playbackRate = rate;
    },
    setMuted(muted) {
      mediaElement.muted = muted;
    },
    getCurrentTime() {
      return mediaElement.currentTime || 0;
    },
    destroy() {
      mediaElement.removeEventListener('timeupdate', handleTimeUpdate);
      mediaElement.removeEventListener('loadedmetadata', handleLoadedMetadata);
      mediaElement.removeEventListener('play', handlePlay);
      mediaElement.removeEventListener('pause', handlePause);
    },
  };
}
