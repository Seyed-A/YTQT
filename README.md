# YTQT — Stream YouTube to QuickTime Player on macOS

**YTQT** lets you browse the standard YouTube web interface (with Shorts hidden via an extension of your choice) and automatically open long-form videos at up to **1080p** directly in **QuickTime Player** via `yt-dlp` and `ffmpeg`—complete with native **MacBook Touch Bar thumbnail timeline scrubbing** and auto-closing browser tabs.

---

## Features
* **Standard YouTube UI:** Browse YouTube normally in your browser while filtering out Shorts.
* **Homepage New-Tab Workflow:** Clicking a video on the YouTube homepage opens it in a temporary tab, hands off the video ID to `YTQT.app`, and closes the tab once QuickTime launches.
* **1080p Local Remuxing:** Downloads 1080p H.264 (`avc1`) video and AAC (`m4a`) audio in parallel (`-N 16`), stream-copies them into a local `/tmp/` MP4 via `ffmpeg`, and opens it in QuickTime Player so Touch Bar timeline previews and scrubbing work without buffering.
* **Automatic Cleanup:** Clears previous temporary video files in `/tmp/` before each new playback.

---

## Requirements
* **macOS** (Apple Silicon or Intel)
* **`yt-dlp`** and **`ffmpeg`** installed via Homebrew
* A userscript manager extension (**Violentmonkey**, **Tampermonkey**, or **Userscripts for Safari**)
* *(Optional)* **Unhook** or **Hide YouTube Shorts** browser extension to keep your feed strictly long-form

---

## Installation Guide

### Step 1: Install `yt-dlp` and `ffmpeg`
Open **Terminal** and install both dependencies using Homebrew:

```bash
brew install yt-dlp ffmpeg
```

---

### Step 2: Install `YTQT.app`
1. Open **`YTQT.dmg`**.
2. Drag **`YTQT.app`** into your **`Applications`** folder.
3. *(First-time launch)* Right-click **`/Applications/YTQT.app`** and select **Open** once so macOS registers the `ytqt://` URL scheme and bypasses Gatekeeper for unsigned apps.

To verify the URL handler works, run this in Terminal:
```bash
open "ytqt://dQw4w9WgXcQ"
```
You will see a macOS notification while `yt-dlp` fetches and remuxes the 1080p stream, followed by QuickTime Player launching automatically.

---

### Step 3: Install the Userscript (`youtube-to-quicktime.user.js`)
1. Install **Violentmonkey** (recommended) or **Tampermonkey** in your browser.
2. Open the extension dashboard and drag **`youtube-to-quicktime.user.js`** onto the window (or click **+** -> **Create a new script** and paste the code below):

```javascript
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
```

3. Click **Save & Close**.

---

## Usage
1. Open YouTube in your browser.
2. Click any long-form video.
3. When your browser asks **"Open YTQT.app?"**, click **Open** (check *"Always allow"* so future clicks launch seamlessly).
4. The temporary browser tab closes automatically, `YTQT` notifies you while downloading/remuxing 1080p, and **QuickTime Player** opens the video with Touch Bar timeline scrubbing enabled.

---

## Troubleshooting
* **`No application knows how to open URL ytqt://...`**: Open `/Applications/YTQT.app` once manually, or run:
  ```bash
  /System/Library/Frameworks/CoreServices.framework/Frameworks/LaunchServices.framework/Support/lsregister -R -f /Applications/YTQT.app
  ```
* **Browser tab doesn't close automatically:** Ensure your userscript manager has `// @grant window.close` enabled (in Tampermonkey, enable **Allow `window.close()`** under *Settings -> Config Mode: Advanced*).
* **`YTQT Error: Failed to download/remux stream`:** Update `yt-dlp` and `ffmpeg` via `brew upgrade yt-dlp ffmpeg`.
