# Messy

Messy is a local-first campus dining PWA with a historical October 2026 menu, personal preferences, plate builder, and meal diary.

Use Node.js 22.18+ or 24 and npm. Run `npm ci`, `npm test`, `npm run dev`, or `npm run build` followed by `npm run preview`. Use the production preview to test offline access after an online visit.

If dependency extraction fails on Windows, copy the working source, configuration, and lockfile into a short local path before installing. Preferences and diary data stay in browser storage for the origin used to open the app.

This branch restores the approved Phase 04 runtime source, tests, and images from the local build staging copy. Earlier unpublished commit objects were unavailable.

## Manage menus locally

Open the preview with ?admin=1. See [the import and catalog guide](docs/menu-management.md) for CSV and JSON formats, review, versioning and nutrition provenance. See the [SRM release guide](docs/release.md) for Excel, photo OCR, enrichment and publishing.
