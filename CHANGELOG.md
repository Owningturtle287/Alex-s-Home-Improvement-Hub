# Changelog

All notable changes to Home Improvement Hub are recorded here, newest first.

Historical version labels before 0.6.1 are reconstructed from the main-branch commits. Previous builds retained 0.0.1 in package metadata; these labels are not previously published Git tags. Dates are commit dates, not a claim of successful deployment on every platform. Feature updates increment the minor version, and fixes increment the patch version while the app remains pre-1.0.

## 0.6.2 — Changelog deployment fix (2026-12-04)

- Fixed the changelog consistency test's TypeScript file-path incompatibility that blocked the 0.6.1 GitHub Pages deployment.
- Kept the full release history and expandable Settings changelog intact.

## 0.6.1 — Version history (2026-12-04)

Source commit: [d13ea06](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/d13ea06).

- Reconstructed the changelog from the repository's original commits, with separate entries for feature updates and fixes.
- Added expandable release history in Settings and synchronized the app, package, and backup version labels.

## 0.6.0 — Branded header & completion history (2026-12-04)

Source commit: [1fb83f1](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/1fb83f1).

- Redesigned the header with a serif wordmark, blue accents, and a larger logo.
- Checked-off tasks and shopping items now appear on the Hub calendar on their completion date.
- Unchecking or deleting an entry removes its calendar note; renaming it updates the note. Completion notes do not send reminders.

## 0.5.1 — Startup deployment fix (2026-12-04)

Source commit: [57595e6](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/57595e6).

- Replaced an incompatible React Native overlay style that caused the GitHub Pages TypeScript check to fail.
- Preserved the cinematic animation while restoring the web build.

## 0.5.0 — Cinematic startup (2026-12-04)

Source commit: [863110e](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/863110e).

- Added a high-resolution blue-logo reveal with a soft gradient, subtle forward zoom, shadows, and a fade into the app.
- Plays at launch and after at least 10 seconds in the background; respects Reduced Motion.
- The Android build succeeded; the web deployment required the 0.5.1 compatibility fix.

## 0.4.0 — Blue theme & project attachments (2026-12-04)

Source commit: [3222d8f](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/3222d8f).

- Replaced the green interface with a light blue and navy color scheme, including dark mode.
- Removed the Custom tab, moving existing custom entries into Tasks, and centered task and shopping editors.
- Added optional prices and paid/planned status for tasks and shopping items, synchronized with the Costs dashboard without duplicate records.
- Added local file and image attachments, selectable cover photos, and attachment-inclusive backups (10 MiB per file, 50 MiB per profile).
- Moved profile storage to IndexedDB on web and local files on native devices while preserving existing data.
- Removed the device-calendar export feature; retained foreground alerts and optional Cloudflare Web Push.

## 0.3.0 — Compact layouts & local reminders (2026-12-04)

Source commit: [2090365](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/2090365).

- Recolored app icons light blue and lowered bottom navigation while preserving safe-area clearance.
- Reduced scrolling with shorter home banners, room photos, compact forms, calendar spacing, and expandable cost summaries and changelog.
- Added scheduled web alerts while the app is visible and running.
- Introduced an optional device-calendar export for closed-app reminders without a backend; later removed in 0.4.0.

## 0.2.0 — Scheduled web notifications (2026-12-04)

Source commit: [741b777](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/741b777).

- Added optional Cloudflare Worker Web Push for scheduled reminders when the Home Screen web app is closed.
- Added subscription synchronization, recurring reminder scheduling, notification links, a delayed test reminder, and disconnect controls.
- Integrated optional Worker deployment into GitHub Actions; only reminder identifiers, times, time zone and subscription data are sent to the service.

## 0.1.0 — Home Screen installation & notification setup (2026-12-04)

Source commit: [c124007](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/c124007).

- Added the web app manifest, Home Screen icons, and Apple touch icon for iPhone installation.
- Added Home Screen notification permission checks and immediate test alerts through a service worker.
- Improved notification setup instructions, device settings access, and web app presentation.

## 0.0.2 — Compact room photos (2026-12-04)

Source commit: [2c8b9c8](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/2c8b9c8).

- Reduced room-card photo heights on mobile while keeping larger images on wider screens.
- Applied the same responsive sizing to suggested rooms and saved rooms.

## 0.0.1 — Initial app release (2026-12-04)

Source commit: [c8ab951](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/commit/c8ab951).

- Created the Home Improvement Hub repository and app, with illustrated rooms, checklists, task suggestions, shopping lists, custom entries, and progress tracking.
- Added USD cost tracking with planned and paid totals, a calendar with recurring events and native reminders, and autosaving notes.
- Added light and dark themes, local profile storage, JSON backup and restore, and GitHub Actions workflows for Pages and Android APK builds.
- Repository initialization preceded the first app build (a38411f).
