(function () {
  function resetCaptionsBox(captionsBox) {
    captionsBox.style.removeProperty('top');
    captionsBox.style.removeProperty('bottom');
    captionsBox.style.removeProperty('transform');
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

    resetCaptionsBox(captionsBox);
    if (!activeTrack) return;

    const cues = Array.from(activeTrack.activeCues);
    // มองหา cue ที่มีค่า line เป็นตัวเลข (เช่น line:17% -> line = 17, snapToLines = false)
    const positionedCue = cues.find(
      (cue) => typeof cue.line === 'number' && Number.isFinite(cue.line)
    );

    if (!positionedCue) return;

    let topPercent = null;
    if (positionedCue.snapToLines === false) {
      // เช่น line:17% ในไฟล์ VTT
      topPercent = Math.max(0, Math.min(90, positionedCue.line));
    } else if (positionedCue.line >= 0 && positionedCue.line <= 5) {
      // กรณี line เป็นลำดับบรรทัดจากด้านบน เช่น line:0, line:1
      topPercent = Math.max(2, Math.min(80, positionedCue.line * 6 + 4));
    }

    if (topPercent !== null) {
      captionsBox.style.setProperty('top', `${topPercent}%`, 'important');
      captionsBox.style.setProperty('bottom', 'auto', 'important');
      captionsBox.style.setProperty('transform', 'none', 'important');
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
