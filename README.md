# Home Improvement Hub

Version **0.0.1**. Organize room checklists, shopping, project costs, calendar reminders, and notes on iPhone, Android, or in a mobile browser.

[Open the web app](https://owningturtle287.github.io/Alex-s-Home-Improvement-Hub/) · [GitHub Actions](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/actions)

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run web
npm run typecheck
npm test
```

Run `npm run android` with Android Studio, or `npm run ios` on a Mac with Xcode. For a phone install, use a native build. The **Build Android APK** workflow produces an installable, debug-signed preview APK in its artifacts. iPhone distribution requires Apple signing.

## Publish the web app

Set **Settings → Pages → Source** to **GitHub Actions** once. Run **Publish app to GitHub Pages** in Actions or push to `main`. The deployment opens at the repository’s GitHub Pages URL.

## Add to iPhone Home Screen

Open the published app in Safari, then choose **Share → Add to Home Screen**. Open it from the Home Screen icon. In **Settings → Notifications**, allow access and send a test alert. A Home Screen installation may keep its own data. Export a backup before replacing an existing icon.

## Data and reminders

The app automatically saves profile changes on the current device or browser. **Settings → Backup** can export a JSON file and restore it on another device. Backups contain all profile data.

Room progress covers tasks and purchases. Custom entries have their own checkboxes. Costs are recorded in US dollars and grouped by room, with separate planned and paid totals.

Calendar events can be all day or timed and can repeat daily, weekly, monthly, or yearly. Scheduled device reminders use the native app and operating-system notification permission. The Home Screen web app can request permission and show a test alert. Enable Lock Screen and banner alerts as desired in device settings. On Android, **Settings → Notifications → Allow exact reminder times** opens the system control for more precise timing. For repeating reminders whose selected start is beyond the next matching date, the app queues dated occurrences until a native recurring schedule can take over. Open the app periodically while those reminders are pending. The app keeps up to 60 upcoming native requests at a time.
