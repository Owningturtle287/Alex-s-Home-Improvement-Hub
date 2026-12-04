# Home Improvement Hub

Version **0.6.1**. Organize room checklists, shopping, project costs, calendar reminders, and notes on iPhone, Android, or in a mobile browser.

[Open the web app](https://owningturtle287.github.io/Alex-s-Home-Improvement-Hub/) · [GitHub Actions](https://github.com/Owningturtle287/Alex-s-Home-Improvement-Hub/actions)

See [CHANGELOG.md](CHANGELOG.md) or **Settings → Changelog** for the complete version history.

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

## Startup animation

A short, approximately 1.4-second logo reveal plays at launch and when returning after at least 10 seconds in the background. It uses the existing high-resolution blue app icon, a subtle forward scale, and a crossfade into the current screen. Reduced Motion skips the animation. No video, network request, or additional dependency is needed for the animation.

## Data and reminders

The app automatically saves profile changes on the current device or browser. **Settings → Backup** can export a JSON file and restore it on another device. Backups contain all profile data.

Room progress covers tasks and purchases. Checking off a task or shopping item records the local completion date and displays a small, non-reminder note on the Hub calendar. Unchecking or deleting the entry (or deleting its room) removes that note automatically. Rechecking uses the new date. Previously completed items without recorded dates are not retroactively dated. Existing custom entries move to Tasks. Tasks and shopping items can have an optional cost, independent paid/planned status, multiple local file/photo attachments, and a selected JPEG, PNG, WebP or GIF cover image. Costs automatically appear in the Costs dashboard; edits there update the same entry. Deleting an entry removes its linked cost; deleting a room keeps its costs under Whole home. Attachments are limited to 10 MiB per file and 50 MiB per profile, stored on the device and included in JSON backups. Browser data can be cleared or evicted; export backups regularly.

Calendar events can be all day or timed and can repeat daily, weekly, monthly, or yearly. Scheduled reminders are delivered by the native apps or the Home Screen web app with its Web Push service connected. Grant operating-system notification permission in the app first. Enable Lock Screen and banner alerts as desired in device settings. On Android, **Settings → Notifications → Allow exact reminder times** opens the system control for more precise timing. For repeating reminders whose selected start is beyond the next matching date, the app queues dated occurrences until a native recurring schedule can take over. Open the app periodically while those reminders are pending. The app keeps up to 60 upcoming native requests at a time.


## Connect scheduled Web Push

The GitHub Pages workflow can deploy the Worker in `push-worker/` to a Cloudflare account. It also builds the website with the Worker’s URL. Set these repository Actions secrets, then run **Publish app to GitHub Pages**:

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`, using Cloudflare’s **Edit Cloudflare Workers** template scoped to the target account

To connect an existing deployment, set the repository Actions variable `HUB_PUSH_URL` to its HTTPS base URL and run the same workflow. The Worker’s `APP_URL` must match the published app. On Cloudflare Workers Free, use the SQLite Durable Object configuration provided in the repository.

On iPhone, open the installed Home Screen app, choose **Settings → Notifications → Allow notifications**, and send a test reminder. Lock the screen for the 15-second test. Without a Worker, the web app sends recent due reminders while it is visible and running. Mobile browsers can suspend the app; foreground alerts cannot be guaranteed when the screen is locked or the app is closed. The native Android and iOS apps already schedule on-device notifications without a Worker.

The service stores the browser push subscription, time zone, and opted-in reminder IDs and times. Notification text is generic so calendar titles, rooms, costs, and notes stay on the device. Disabling web reminders removes the device schedule from the service.
