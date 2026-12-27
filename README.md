# Training Log — v0.1
A mobile-first, personal strength-training Progressive Web App. No build system, npm, paid services, analytics, account system, or external API is required.

## 1. Try it on your Mac first
1. Extract the ZIP file into a new folder.
2. Open Terminal (search for it using Spotlight).
3. Type `cd ` (including a space), drag the extracted folder into the Terminal window, and press Return. The folder should contain index.html.
4. Run `python3 -m http.server 8000`. Leave Terminal open.
5. In Safari or Chrome visit http://localhost:8000.
6. To stop the local server, press Control-C in Terminal.

If Python 3 is not already available, you can skip this step and use GitHub Pages instead. You can also open index.html directly to look at the interface, but browser storage behaviour for local files varies and service workers do not work there. Do not rely on local-file mode for real records.

## 2. Put it online for free (GitHub Pages)
1. Create a free account at https://github.com/signup and verify your email.
2. On GitHub, choose New repository. Name it `training-log` and choose Public. You can initialise it with a README if useful.
3. Choose Add file > Upload files. Drag the **contents** of the extracted folder (not the ZIP or outer folder) into GitHub's upload area. Keep the icons folder intact. Confirm that index.html, styles.css, app.js, sw.js, manifest.webmanifest and icons/ are at repository root. The README and tests are optional. No build is required.
4. Commit the files to the main branch.
5. Open the repository's Settings > Pages. Under Build and deployment, choose Deploy from a branch; select main and /(root); save.
6. Wait for Pages to finish deploying. The Pages settings page will show the actual website URL, usually https://YOUR-USERNAME.github.io/training-log/. Open that URL on your phone.
7. If it shows 404, check the deployment status under Actions and make sure index.html is at the selected root.

Only upload application source, never a workout backup, CSV export, real personal details or passwords. On GitHub Free the repository and site are publicly visible. The app itself stores workouts locally in each browser.

Official guides:
- https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- https://support.apple.com/en-gb/guide/iphone/iphea86e5236/ios

## 3. Install on your iPhone
1. Open the published HTTPS address in Safari.
2. Use Share (or Page Menu > Share), choose Add to Home Screen.
3. If offered, enable Open as Web App, then tap Add.
4. Launch Training Log from the Home Screen. Allow it to load once while online.
5. Test offline: turn on Airplane Mode, switch Wi-Fi off, close and reopen the app, and try recording a demo set. Re-enable connectivity afterwards.

The first visit needs internet access. The service worker caches the app shell for later offline use on compatible browsers. Background timer notifications are NOT implemented. A countdown uses a stored deadline so the display can catch up when the app returns to the foreground.

## 4. Use it
- First launch contains clearly labelled fictional history to demonstrate the dashboard, prior weights, and chart.
- Start a workout and choose either Remove examples & start for real training or Try a demo workout for practice.
- Alternatively, use Remove on the example banner or Settings to delete the examples. Demo workouts are marked as examples too.
- Tap a routine to preview, edit targets or start it. Three editable starter routines are supplied; the suggested next routine follows the last recorded routine in order. It is not a calendar-based training recommendation.
- Set weight in kilograms (external load only) and reps. For dumbbells use a consistent convention; the app treats the entered weight as the logged external load and does not automatically double it. For bodyweight-only sets enter 0 kg. Tick a set to record it and start the rest timer.
- Add/remove sets or exercises mid-session. Finish saves completed sets only. The app remembers an active session after reload.
- History shows expandable sessions; Progress shows the heaviest completed set and recent session maxima by exercise, plus weekly volume.
- Settings lets you change rest duration, add a custom exercise, export CSV, back up all data as JSON and restore a compatible JSON backup. Restoring replaces all current records.
- Backup regularly: save the JSON file to your private iCloud Drive or another location you control. CSV is for spreadsheets, not restoring the application.

## 5. What is in the source
- index.html: app shell and navigation.
- styles.css: mobile-first layout, dark charcoal and muted green colours.
- app.js: screens, logging, data model, local persistence, backup, charts and timer.
- manifest.webmanifest and icons/: install metadata and home screen icons.
- sw.js: versioned offline application shell.
- tests/logic-test.cjs: dependency-free mocked runtime test; run `node tests/logic-test.cjs` if Node.js is installed.

## 6. Privacy and limitations
Workout data is stored in browser IndexedDB, with a localStorage fallback if the database is unavailable. Data is not uploaded by the app. GitHub or any hosting provider can still receive routine web request metadata, such as IP address. The browser may clear local data, or you may lose it when switching device, deleting the web app, opening a different URL, or clearing browser storage. Browser and home screen copies can also have separate storage. Export JSON regularly. Do not use private browsing for real logging. Do not use multiple tabs to edit the same workout concurrently.

This is a prototype, dark mode only. There is no native integration, account sync, notification scheduler, exercise editing/deletion, routine deletion/reordering, or calendar scheduling. The example exercise selection and targets are illustrative, not personalised training prescriptions.

Verification: JavaScript syntax, manifest and icon paths, and mocked logic tests passed (demo removal, storage fallback, reload, set logging, volume, timer state, previous weights, history, progress, backup validation). Actual browser rendering, IndexedDB, service worker caching and iPhone installation are not yet verified because a working browser was not available in the development workspace. Test those before relying on it for real sessions.

When updating the app, change CACHE in sw.js to a new unique version so the new assets are downloaded. Keep a backup before updating.
