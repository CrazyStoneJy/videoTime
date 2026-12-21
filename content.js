(() => {
  if (window.__videoDurationTrackerInstalled) return;
  window.__videoDurationTrackerInstalled = true;
  const watched = new WeakMap();
  const ids = new WeakMap();
  const documentId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  let nextId = 1;
  const videoId = video => {
    if (!ids.has(video)) ids.set(video, `${documentId}:v${nextId++}`);
    return ids.get(video);
  };
  function scan() {
    const sources = new Set();
    const videos = [...document.querySelectorAll('video')].filter(video => {
      const rect = video.getBoundingClientRect();
      const style = getComputedStyle(video);
      // A player may keep an empty video element with a source or metadata.
      // Require decoded video dimensions and a usable duration before counting it.
      const hasDuration = (Number.isFinite(video.duration) && video.duration > 0) || video.duration === Infinity;
      if (!video.currentSrc || video.readyState < 2 || !video.videoWidth || !video.videoHeight ||
          !hasDuration || !rect.width || !rect.height ||
          style.visibility === 'hidden' || style.display === 'none') return false;
      if (sources.has(video.currentSrc)) return false;
      sources.add(video.currentSrc);
      return true;
    });
    const now = performance.now();
    const items = videos.map(video => {
      const id = videoId(video);
      const previous = watched.get(video);
      let delta = 0;
      if (previous && previous.playing && !video.seeking) {
        const wall = Math.max(0, (now - previous.time) / 1000);
        const media = Math.max(0, video.currentTime - previous.position);
        // Ignore seeks and background suspensions; playback rate is reflected by media time.
        if (wall < 15 && media > 0 && media <= wall * Math.max(1, previous.rate) + 1.5) {
          delta = Math.min(wall, media / Math.max(0.1, previous.rate));
        }
      }
      watched.set(video, { time: now, position: video.currentTime, playing: !video.paused && !video.ended && !video.seeking, rate: video.playbackRate || 1 });
      const duration = Number.isFinite(video.duration) ? video.duration : null;
      const title = video.getAttribute('aria-label') || video.getAttribute('title') || document.title || location.hostname;
      return { id, title: title.trim(), url: location.href, site: location.hostname.replace(/^www\./, ''), duration, currentTime: Number.isFinite(video.currentTime) ? video.currentTime : 0, paused: video.paused, ended: video.ended, playbackRate: video.playbackRate || 1, watchedDelta: delta };
    });
    chrome.runtime.sendMessage({ type: 'VIDEO_SNAPSHOT', url: location.href, items, timestamp: Date.now() }).catch(() => {});
  }
  const observer = new MutationObserver(() => scan());
  observer.observe(document.documentElement, { childList: true, subtree: true });
  setInterval(scan, 1000);
  document.addEventListener('loadedmetadata', scan, true);
  document.addEventListener('play', scan, true);
  document.addEventListener('pause', scan, true);
  scan();
})();
