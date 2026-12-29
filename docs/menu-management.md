# Local menu management

Open the app with `?admin=1`. This entry point is a local development tool. People with access to the same browser origin can open it. Admin data, personal preferences, and diary entries use separate browser storage keys. Export accepted versions for safekeeping before clearing site data.

## Spreadsheet template

Open [menu-template.csv](../public/menu-template.csv) in a spreadsheet app. Keep the header names, mark date and time columns as plain text to prevent spreadsheet autoformatting, and save as UTF-8 CSV. Use one row per dish assignment.

| Columns | Expected data |
| --- | --- |
| `campus_id`, `hall_id` | Stable lowercase IDs with hyphens, repeated on each row |
| `campus_name`, `hall_name` | Display names, repeated on each row |
| `valid_from`, `valid_through` | Inclusive effective bounds in YYYY-MM-DD, repeated on each row |
| `day` | `mon` to `sun` for a recurring schedule, or YYYY-MM-DD for a dated override |
| `meal_id`, `meal_name` | Stable lowercase meal ID and display name |
| `starts_at`, `ends_at` | HH:MM in Asia/Kolkata. An earlier end time denotes overnight service. Each meal ID has one consistent definition per snapshot. |
| `dish_name`, `category` | Catalog name or declared alias, and category label |
| `highlighted` | `true`, `false`, or blank |

A dated schedule replaces the entire weekly pattern on that day. For a closed date, fill only the location, effective range and date fields. Dates outside the effective range and duplicate assignments block acceptance. Service gaps with no listed dishes remain empty.

## Review and accept

1. Upload a CSV or JSON file under 1 MB. Standard Messy menu JSON and exported `messy-menu-v1` envelopes are supported. The editor also accepts a blank draft.
2. Review location, meal times and rows. Exact names and declared aliases can match automatically. New or ambiguous dishes and conflicting imported catalog records need explicit review. Give different preparations distinct names and stable IDs.
3. Review added, removed and updated assignments and any range or timing changes. Accept the local version when validation passes. Menu history keeps previous versions and exports complete JSON snapshots. Used dish records and their recipe dependencies travel with the export.
4. Open the student view. An effective local menu takes precedence over the archive by default. Full Menu lets students select earlier and future versions. The original October archive remains selectable.

## Food and nutrition records

The dish catalog starts with the original menu IDs and food records. Dedicated photos link to the established image library and its attribution. Aliases are intended for the same preparation. Catalog edits apply to future snapshots, and prior diary entries retain their original estimates.

Nutrition entries distinguish measured, sourced reference, recipe estimate and unknown. Mark a value measured only when its source documents the actual measurement. The existing rice, banana and boiled-egg pilot uses [USDA FoodData Central](https://fdc.nal.usda.gov/api-guide/) public-domain data. Other dishes remain unknown until sourced. For recipe estimates, enter ingredient weights in the reference preparation state, total cooked yield and serving grams. Each ingredient contributes its nutrients in proportion to weight. The serving receives its share of the cooked yield. Missing values propagate per nutrient.

Future photograph and PDF adapters can return the same unaccepted draft through `MenuExtractionAdapter` in `src/domain/menu-import.ts`. Manual review is required before acceptance.
