# AuraMess — SRM Oct '26 Chrono-Culinary OS

A lightweight, zero-build Progressive Web App (PWA) that provides an offline-first, time-aware daily mess schedule for SRM (October 2026). Built with vanilla ES6, Tailwind via CDN, GSAP animations, IndexedDB for persistence, and a small service worker for offline support.

## Features

- Offline-first PWA: manifest.json + sw.js for caching and installable behavior.
- Live, second-by-second cron engine that tracks meal windows (Breakfast/Lunch/Snack/Dinner).
- 15-minute pre-meal push/notification alarms (uses the Web Notification API).
- IndexedDB persistence with localStorage fallback; users can add custom dishes and favorites.
- Rich glassmorphic UI with animated ambient orbs, confetti bursts, and GSAP-powered 3D card transitions.
- Dietary filters (veg / non-veg / highlighted), search, and a time-travel simulator for testing meal windows.

## Repository layout

- index.html — single-page shell and UI markup
- app.js — main application logic (menu data, IndexedDB wrapper, cron engine, renderer, PWA integration)
- styles.css — custom glassmorphic styles and time-of-day theming variables
- manifest.json — PWA metadata
- sw.js — service worker (offline caching, notifications support)

## Quick start (development)

This project is a static site — you can run it with any static file server. Examples:

- Using Python 3:

  python -m http.server 8080

- Using Node (serve):

  npx serve -s . -l 8080

Then open http://localhost:8080/index.html in your browser.

Notes:
- For push notifications and service worker behavior, open the app over HTTPS or use `localhost` during development.
- iOS Safari currently does not support Web Push; the app shows an install banner and fallback to Add to Home Screen.

## How it works (high level)

- DEFAULT_SRM_MENU in `app.js` holds the week's official menu (extracted from the provided SRM schedule).
- MEAL_BLOCKS defines meal windows, alarm offsets (15 minutes prior), and UI accenting.
- MessDatabase is a tiny IndexedDB wrapper that stores `menu_oct26` and `favorites` (falls back to localStorage if IndexedDB unavailable).
- The cron ticker (tickCronEngine) runs every second to update the clock, atmospheric palette, live/next detection, progress bars, and fires notifications/confetti when meal windows become live.
- The Time-Travel Simulator lets you scrub the time-of-day to test UI states, countdowns, and alarms without waiting.

## Developer notes

- Styling uses Tailwind via CDN; there is no build step.
- `app.js` is intentionally organized: data → DB → state → rendering → interactions → bootstrap.
- When editing the default menu, use the in-app "Add Custom Dish" modal or call `State.db.set('menu_oct26', menu)` in the console for testing.

## Contributing

If you'd like to improve documentation, add tests, or propose UI/UX changes, open an issue or a PR. Keep the project zero-build unless a clear benefit requires a bundler.

## License

No license specified. If this is intended for public reuse, consider adding an open-source license (e.g., MIT) in a LICENSE file.
