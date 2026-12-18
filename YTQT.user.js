// ==UserScript==
// @name         YouTube to QuickTime (Auto-Close)
// @include      /\b(youtube\.com|youtu\.be)\b/
// @run-at       document-start
// @grant        window.close
// ==/UserScript==

(() => {
  let triggered = false;

  const getVideoId = (urlStr) => {
    const url = new URL(urlStr, location.origin);
    if (url.pathname === '/watch') return url.searchParams.get('v');
    if (url.hostname.endsWith('youtu.be')) return url.pathname.slice(1);
    return null;
  };

  const triggerAndClose = (urlStr) => {
    const v = getVideoId(urlStr);
    if (!v || triggered) return false;
    triggered = true;

    window.location.href = `ytqt://${v}`;

    let leftPage = false;
    const closeWhenBack = () => {
      if (leftPage) window.close();
    };

    window.addEventListener('blur', () => { leftPage = true; });
    window.addEventListener('focus', closeWhenBack);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) leftPage = true;
      else closeWhenBack();
    });

    return true;
  };

  // 1. Direct /watch or youtu.be load (including tabs opened from the homepage)
  triggerAndClose(location.href);

  // 2. Clicks on video links
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href*="/watch?v="], a[href*="youtu.be/"]');
    if (!link || !getVideoId(link.href)) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    // Always open in a new tab when clicking from the YouTube homepage
    if (location.pathname === '/') {
      window.open(link.href, '_blank', 'noopener');
      return;
    }

    triggerAndClose(link.href);
  }, true);

  // 3. YouTube SPA navigation fallback
  if (self.navigation) {
    navigation.addEventListener('navigatesuccess', () => triggerAndClose(location.href));
  }
  window.addEventListener('yt-navigate-start', (e) => {
    if (e.detail?.url) triggerAndClose(e.detail.url);
  });
})();

