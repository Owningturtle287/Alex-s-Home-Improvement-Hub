// Historical labels were reconstructed from the main-branch commit history.
// Earlier builds kept 0.0.1 in their package metadata; these are not Git tags.
export type Release = {
  version: string;
  date: string;
  title: string;
  commit?: string;
  changes: readonly string[];
};
export const releases: readonly Release[] = [
  {
    "version": "0.6.2",
    "title": "Changelog deployment fix",
    "changes": [
      "Fixed the changelog consistency test's TypeScript file-path incompatibility that blocked the 0.6.1 GitHub Pages deployment.",
      "Kept the full release history and expandable Settings changelog intact."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.6.1",
    "title": "Version history",
    "commit": "d13ea06",
    "changes": [
      "Reconstructed the changelog from the repository's original commits, with separate entries for feature updates and fixes.",
      "Added expandable release history in Settings and synchronized the app, package, and backup version labels."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.6.0",
    "title": "Branded header & completion history",
    "commit": "1fb83f1",
    "changes": [
      "Redesigned the header with a serif wordmark, blue accents, and a larger logo.",
      "Checked-off tasks and shopping items now appear on the Hub calendar on their completion date.",
      "Unchecking or deleting an entry removes its calendar note; renaming it updates the note. Completion notes do not send reminders."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.5.1",
    "title": "Startup deployment fix",
    "commit": "57595e6",
    "changes": [
      "Replaced an incompatible React Native overlay style that caused the GitHub Pages TypeScript check to fail.",
      "Preserved the cinematic animation while restoring the web build."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.5.0",
    "title": "Cinematic startup",
    "commit": "863110e",
    "changes": [
      "Added a high-resolution blue-logo reveal with a soft gradient, subtle forward zoom, shadows, and a fade into the app.",
      "Plays at launch and after at least 10 seconds in the background; respects Reduced Motion.",
      "The Android build succeeded; the web deployment required the 0.5.1 compatibility fix."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.4.0",
    "title": "Blue theme & project attachments",
    "commit": "3222d8f",
    "changes": [
      "Replaced the green interface with a light blue and navy color scheme, including dark mode.",
      "Removed the Custom tab, moving existing custom entries into Tasks, and centered task and shopping editors.",
      "Added optional prices and paid/planned status for tasks and shopping items, synchronized with the Costs dashboard without duplicate records.",
      "Added local file and image attachments, selectable cover photos, and attachment-inclusive backups (10 MiB per file, 50 MiB per profile).",
      "Moved profile storage to IndexedDB on web and local files on native devices while preserving existing data.",
      "Removed the device-calendar export feature; retained foreground alerts and optional Cloudflare Web Push."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.3.0",
    "title": "Compact layouts & local reminders",
    "commit": "2090365",
    "changes": [
      "Recolored app icons light blue and lowered bottom navigation while preserving safe-area clearance.",
      "Reduced scrolling with shorter home banners, room photos, compact forms, calendar spacing, and expandable cost summaries and changelog.",
      "Added scheduled web alerts while the app is visible and running.",
      "Introduced an optional device-calendar export for closed-app reminders without a backend; later removed in 0.4.0."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.2.0",
    "title": "Scheduled web notifications",
    "commit": "741b777",
    "changes": [
      "Added optional Cloudflare Worker Web Push for scheduled reminders when the Home Screen web app is closed.",
      "Added subscription synchronization, recurring reminder scheduling, notification links, a delayed test reminder, and disconnect controls.",
      "Integrated optional Worker deployment into GitHub Actions; only reminder identifiers, times, time zone and subscription data are sent to the service."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.1.0",
    "title": "Home Screen installation & notification setup",
    "commit": "c124007",
    "changes": [
      "Added the web app manifest, Home Screen icons, and Apple touch icon for iPhone installation.",
      "Added Home Screen notification permission checks and immediate test alerts through a service worker.",
      "Improved notification setup instructions, device settings access, and web app presentation."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.0.2",
    "title": "Compact room photos",
    "commit": "2c8b9c8",
    "changes": [
      "Reduced room-card photo heights on mobile while keeping larger images on wider screens.",
      "Applied the same responsive sizing to suggested rooms and saved rooms."
    ],
    "date": "2026-12-04"
  },
  {
    "version": "0.0.1",
    "title": "Initial app release",
    "commit": "c8ab951",
    "changes": [
      "Created the Home Improvement Hub repository and app, with illustrated rooms, checklists, task suggestions, shopping lists, custom entries, and progress tracking.",
      "Added USD cost tracking with planned and paid totals, a calendar with recurring events and native reminders, and autosaving notes.",
      "Added light and dark themes, local profile storage, JSON backup and restore, and GitHub Actions workflows for Pages and Android APK builds.",
      "Repository initialization preceded the first app build (a38411f)."
    ],
    "date": "2026-12-04"
  }
];
