# EverythingWrapped

A local Chrome extension for replaying your web time as a story.

## Install
1. Download and unzip this repository or clone it. Keep the folder on disk.
2. Open `chrome://extensions` in Chrome 120 or newer and enable Developer mode.
3. Click **Load unpacked** and select the **extension** folder containing manifest.json.
4. Pin EverythingWrapped. Visit a website, then click the extension icon to open your overview. Choose a period and **Play my story**. Use the arrows to move through it and Escape to exit.

Tracking starts at installation. There is no import from browser history. Today and rolling ranges include the current local date. Last month and last year use complete prior calendar periods. Custom dates include both endpoints.

## What counts

Only the active HTTP or HTTPS tab in the focused Chrome window counts. The first two minutes without system input count as active. Further time counts as idle until input resumes. Passive video watching or reading can therefore appear as idle. Locked screens, private windows, internal pages and time in other apps are excluded.

Chrome events and a 30-second checkpoint drive timing. Gaps longer than 90 seconds are discarded to avoid charging sleep time. Delayed events, sleep or an abrupt browser exit can affect totals. Times are grouped by local clock at recording time.

## Privacy and controls

Tracking settings lets you pause, resume or erase the history. Chrome's tabs permission lets the worker read the focused URL. It keeps only the hostname (removing www.), daily active and idle totals per hostname, hourly totals across sites, settings and a timing checkpoint. No page paths, queries, titles or input contents are saved. The idle and alarms permissions support timing. Local and unlimited storage allow long histories. No telemetry, sync or remote requests. Data stays in this profile until erased or the extension is removed.

## Development

No build or dependencies. Run `node --test` with Node 24. To check timing manually, focus a website for three minutes without input, then open the overview. Expect about two active minutes and one idle minute. Switch to another application and verify the website totals stop growing.
