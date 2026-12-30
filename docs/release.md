# SRM University–AP menu releases

## Local upload, review and publish

Use Node 22.18+ or Node 24. Run `npm ci` and `npm run dev -- --host 127.0.0.1`. Open the printed URL with `?admin=1`. Keep the admin preview on loopback.

1. Upload CSV, Excel, Messy JSON, JPEG, PNG, WebP or UTF-8 OCR text. The importer fingerprints the original bytes locally and alerts you if that file was already imported.
2. Review the campus, hall, validity window, meal times and dish matches. Resolve every uncertain match, and compare OCR with the photograph before accepting. The local photo processor uses Windows OCR and the installed language. Its PowerShell child process runs the repository script with a process-only RemoteSigned policy. Windows policy settings are preserved. A clear crop with day and meal headings yields a better draft. Use the hosted OCR workflow or enter the data manually if the device has no Windows OCR language.
3. Add closures and special-menu messages in Dated changes. A closure removes service for that campus date. To replace dishes for a special menu, add rows with that exact date. Dated rows replace the full day, so include every meal served that day. A dated hours override inherits the day's dish assignments and affects only the selected meal.
4. Accept the local version and export the shared release from Accepted versions. Keep a local copy of each approved release and the original sheet.
5. After release approval, update `public/srm-menu.json` on GitHub using the exported file. The repository owner dispatches **Publish approved SRM menu** on `main`. Set Settings → Pages → Source to GitHub Actions and protect the Pages deployment environment for `main`. Standard hosted runners and Pages on a public GitHub repository meet the ₹0 budget. See [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) and [GitHub Pages deployment action](https://github.com/actions/deploy-pages).

For hosted OCR, the owner may commit a **public menu photograph** under `menu-inbox/` and dispatch **Extract menu photo for review**. Download the one-day text artifact and upload the text in local admin. Keep student data and private photographs off GitHub. The workflow uses Tesseract with English output. It produces a review draft. The owner approves and publishes the resulting menu.

## Spreadsheet template

Open [menu-template.csv](../public/menu-template.csv) in LibreOffice Calc or another spreadsheet editor. Replace sample hall, dates, and dishes with approved SRM University–AP data. Use the first worksheet, keep the header names, and store dates, times and IDs as literal text. Supported choices are `mon`–`sun` for recurring days, `YYYY-MM-DD` for a complete dated replacement, `HH:MM` for 24-hour campus time and `true` or `false` for highlighted. Write one dish assignment per row. The importer accepts comma-separated CSV and ordinary .xlsx files up to 1 MB. Use CSV for spreadsheets with unusual layouts, formula-generated values or legacy formats.

## Food imagery and nutrition

Run `node scripts/commons-images.mjs discover report.json [snapshot-or-shared-release.json]` to find candidate images for new dishes. Omit the optional input to survey the historical October catalog. Reuse the same report path to resume. The script ranks by name overlap, description, dimensions and shape, retries rate-limited requests and stops after consecutive errors. Report files are review material. Keep them outside Git.

Check each match and license on its source page before adding the exact file title and page ID to an approvals file like `scripts/commons-approvals.json`. Run `node scripts/commons-images.mjs acquire report.json scripts/commons-approvals.json` with FFmpeg on PATH or set `MESSY_FFMPEG` to a local executable. Only approved assets are downloaded. Commons licenses are checked again, transformed WebP files use deduplicated content paths, and the registry records photographer, original page and license. The 420 px and 144 px WebP derivatives retain the original license, including ShareAlike. Credits are visible in the app. The initial approved images cover Pesarattu, Medu Wada, Guava and Gulab Jamun. Use `node scripts/commons-images.mjs discover-flickr report.json 'Dish Name'` for a targeted alternate search via Openverse. Review the Flickr page and use the same acquisition command with `scripts/flickr-approvals.json` as an example. The original page must still expose the matching Creative Commons license and indexed image. [Openverse image search and license guidance](https://docs.openverse.org/api/reference/made_with_ov.html). [Wikimedia Commons machine-readable licensing metadata](https://commons.wikimedia.org/wiki/Help:Machine-readable_data).

Nutrition uses exact or explicitly reviewed name matches from USDA FoodData Central SR Legacy. These are reference estimates per 100 g. In the catalog, existing estimates are preserved and the exact-match action fills only unknown records. Recipe estimates require an ingredient reference, ingredient quantities, cooked yield and serving weight. Missing values remain unknown. Record the reference link and methodology in the catalog. [USDA FoodData Central usage](https://fdc.nal.usda.gov/api-guide/).

## Recovery and physical iPhone acceptance

The Pages build validates the public data and requires at least one accepted SRM snapshot. It excludes the admin interface. The release contains the public menu and dish records used by those snapshots. The app keeps the last validated feed and the service worker stages each complete release before offering an update. If you receive an invalid data file, correct the draft and export a new release. To revert an incorrect menu that has already gone live, accept the previous good snapshot as a new version and export a new release. Retain the previous snapshot and labels for audit.

After the owner approves an HTTPS Pages deployment, verify its project-subpath URL on a physical iPhone:

- Open in Safari, browse Today and Full Menu, then use Share → Add to Home Screen and open from the app icon.
- Test portrait and landscape, text enlargement, VoiceOver and Reduce Motion. Check the date strip, navigation, modal dismissal and safe areas.
- Save a dish, log and undo an entry, add a diary note and reload. Confirm the diary remains local. Export a private backup to Files before clearing website data.
- After one online launch and completed service worker installation, enable Airplane Mode, relaunch the installed app and check the last accepted menu, food images and diary.
- With a deliberately dated test schedule, verify a closure, changed time and the next meal after midnight. Background and resume through a meal boundary.
- Publish a newer approved test release when authorized. Verify the update control, redeploy the repaired data if required, and reopen offline. Browser automation cannot establish iOS installation, eviction behavior or device performance.

## October test preview

Run `npm run build:preview` then `npm run preview`. The test build ignores local and published schedules. The countdown replays the archive weekday at the current campus time. Use a separate HTTPS testing origin on iPhone so rehearsal diary entries stay separate. The local computer's loopback URL works only on that computer. Rebuild with the normal production command for release.

New category photographs are recorded in scripts/category-approvals.json and the local asset registry. Keep the same discovery report to skip prior queries including empty results and errors. To retry a corrected search, remove just that report entry. Category aliases affect photography only.

The six additional reference matches use the [USDA SR Legacy CSV](https://fdc.nal.usda.gov/download-datasets), nutrients 1008, 1003, 1005 and 1004 per 100 g. Each source label describes the proxy. Replace reference estimates with documented ingredient weights and cooked yield when kitchen records become available.
