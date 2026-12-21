# Video Duration Tracker

Chrome Manifest V3 extension using plain JavaScript.

## Architecture and data flow

1. `content.js` runs in ordinary HTTP(S) pages, observes DOM changes and scans HTML5 `<video>` elements. It counts rendered elements with a loaded source and deduplicates identical sources within each tab. It also samples playback once per second so dynamically inserted players, metadata changes and SPA content are picked up.
2. The content script sends snapshots to `service-worker.js`. The worker coordinates tab lifecycle, deduplicates the live view by tab and element ID, accumulates watched media seconds, and persists live snapshots and watch totals in `chrome.storage.local`.
3. `popup.js` asks the worker for a dashboard snapshot and renders the video count, accumulated watch time, and each detected video.

The worker reinjects the content script into already-open HTTP(S) tabs after installation/update. On navigation or tab close, that tab's live videos are removed. Lifetime and daily watch totals are stored separately in `chrome.storage.local` under `watchHistory` and survive browser restarts. The popup's daily statistics button opens a page with a trend chart and daily breakdown for 7, 30 or 90 days.

Actual watch time measures elapsed playback time, using media progress and playback rate to exclude pauses and large jumps. Daily totals use the browser's local date. Existing totals without dates are preserved in the lifetime total and cannot be assigned to historical days.

## Install

Open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select this directory. Chrome requires the declared HTTP(S) host access so the extension can inspect pages across ordinary tabs. Restricted browser pages and Chrome Web Store pages cannot be injected into.

## Files

- `manifest.json`: MV3 permissions, popup and service worker registration.
- `content.js`: page video discovery and playback sampling.
- `service-worker.js`: tab coordination and local persistence.
- `popup.html`, `popup.css`, `popup.js`: extension dashboard.
