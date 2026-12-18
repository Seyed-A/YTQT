
YTQT — Stream YouTube to QuickTime Player on macOS

YTQT lets you browse the standard YouTube web interface (with Shorts hidden via an extension of your choice) and automatically open long-form videos directly in QuickTime Player via yt-dlp—complete with native MacBook Touch Bar timeline scrubbing and auto-closing browser tabs.

Features

• Standard YouTube UI: Browse YouTube normally in your browser while filtering out Shorts.
• Homepage New-Tab Workflow: Clicking a video on the YouTube homepage opens it in a temporary tab, hands off the video ID to YTQT.app, and closes the tab once QuickTime launches.
• Native QuickTime Playback: Resolves a progressive MP4 stream via yt-dlp so QuickTime's native Touch Bar scrubbing timeline works smoothly.

Requirements

• macOS (Apple Silicon or Intel)
• yt-dlp installed via Homebrew or standalone binary
• A userscript manager extension (Violentmonkey, Tampermonkey, or Userscripts for Safari)
• (Optional) Unhook or Hide YouTube Shorts browser extension to keep your feed strictly long-form

Installation Guide


Step 1: Install yt-dlp

Open Terminal and install yt-dlp using Homebrew:
bash
brew install yt-dlp
Use code with caution.
(Don't have Homebrew? Install the standalone macOS binary instead:)
bash
sudo curl -L https://github.com -o /usr/local/bin/yt-dlp && sudo chmod a+rx /usr/local/bin/yt-dlp
Use code with caution.

Step 2: Install YTQT.app

1. Open YTQT.dmg.
2. Drag YTQT.app into your Applications folder.
3. (First-time launch) Right-click /Applications/YTQT.app and select Open once so macOS registers the ytqt:// URL scheme and bypasses Gatekeeper for unsigned apps.
To verify the URL handler works, run this in Terminal:
bash
open "ytqt://dQw4w9WgXcQ"
Use code with caution.
QuickTime Player should launch and begin streaming the video.

Step 3: Install the Userscript

1. Install Violentmonkey (recommended) or Tampermonkey in your browser.
2. Open the extension dashboard and drag youtube-to-quicktime.user.js onto the window (or click + -> Create a new script and paste the code below):
javascript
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
Use code with caution.
3. Click Save & Close.

Usage

1. Open YouTube in your browser.
2. Click any long-form video.
3. When your browser asks "Open YTQT.app?", click Open (check "Always allow" if available so future clicks launch seamlessly).
4. The temporary browser tab closes automatically, and QuickTime Player opens the video with Touch Bar scrubbing enabled.

Troubleshooting

• No application knows how to open URL ytqt://...: Open /Applications/YTQT.app once manually, or run:bash
/System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -R -f /Applications/YTQT.app
Use code with caution.
• Browser tab doesn't close automatically: Ensure your userscript manager has // @grant window.close enabled (in Tampermonkey, enable Allow window.close() under Settings -> Config Mode: Advanced).
• YTQT Error: No stream found: Update yt-dlp via brew upgrade yt-dlp or sudo yt-dlp -U.
