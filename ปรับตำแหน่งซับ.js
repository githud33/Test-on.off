
(function () {
  const CUSTOM_CLASS = 'vtt-line-custom';

  function clearCustomPosition(captionsBox) {
    captionsBox.classList.remove(CUSTOM_CLASS);
    captionsBox.style.removeProperty('--vtt-top');
  }

  function applyVttLinePositions(video) {
    if (!video || !video.textTracks) return;
    const container = video.closest('.plyr') || video.parentElement;
    const captionsBox = container ? container.querySelector('.plyr__captions') : null;
    if (!captionsBox) return;

    const activeTrack = Array.from(video.textTracks).find(
      (t) =>
        (t.kind === 'captions' || t.kind === 'subtitles') &&
        t.mode !== 'disabled' &&
        t.activeCues &&
        t.activeCues.length > 0
    );

    if (!activeTrack) {
      clearCustomPosition(captionsBox);
      return;
    }

    const cues = Array.from(activeTrack.activeCues);
    const positionedCue = cues.find(
      (cue) => typeof cue.line === 'number' && Number.isFinite(cue.line)
    );

    if (!positionedCue) {
      clearCustomPosition(captionsBox);
      return;
    }

    let topPercent = null;
    if (positionedCue.snapToLines === false) {
      topPercent = Math.max(0, Math.min(90, positionedCue.line));
    } else if (positionedCue.line >= 0 && positionedCue.line <= 5) {
      topPercent = Math.max(2, Math.min(80, positionedCue.line * 6 + 4));
    }

    if (topPercent !== null) {
      captionsBox.style.setProperty('--vtt-top', `${topPercent}%`);
      captionsBox.classList.add(CUSTOM_CLASS);
    } else {
      clearCustomPosition(captionsBox);
    }
  }

  function hookTrack(track, video) {
    if (!track || track._vttLineHooked) return;
    track._vttLineHooked = true;
    track.addEventListener('cuechange', () =>
      requestAnimationFrame(() => applyVttLinePositions(video))
    );
  }

  function bindVideo(video) {
    if (!video || video._vttLineBound) return;
    video._vttLineBound = true;

    const schedule = () => requestAnimationFrame(() => applyVttLinePositions(video));

    if (video.textTracks) {
      Array.from(video.textTracks).forEach((t) => hookTrack(t, video));
      video.textTracks.addEventListener('addtrack', (e) => {
        hookTrack(e.track, video);
        schedule();
      });
      video.textTracks.addEventListener('change', schedule);
    }

    const container = video.closest('.plyr') || video.parentElement;
    const captionsBox = container ? container.querySelector('.plyr__captions') : null;
    if (captionsBox && window.MutationObserver) {
      new MutationObserver(schedule).observe(captionsBox, {
        childList: true,
        subtree: true
      });
    }
  }

  document.querySelectorAll('video').forEach(bindVideo);
  if (window.MutationObserver) {
    new MutationObserver(() => {
      document.querySelectorAll('video').forEach(bindVideo);
    }).observe(document.body || document.documentElement, {
      childList: true,
      subtree: true
    });
  }
})();

