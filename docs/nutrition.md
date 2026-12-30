# Nutrition references and personal portions

## Rebuild the local reference subset

Use the [USDA downloads](https://fdc.nal.usda.gov/download-datasets/) for SR Legacy April 2018 CSV and Survey Foods FNDDS 2021–2023 CSV (October 2024 release). Extract both ZIPs into one parent directory, preserving their FoodData_Central_* folders. Keep the full files outside Git. [USDA](https://fdc.nal.usda.gov/) publishes FoodData Central under CC0. Cite USDA Agricultural Research Service, FoodData Central. No key, runtime download or account is needed.

Run with the project Node version from the repo root.

    node scripts/extract-usda.mjs <parent-directory>
    node scripts/nutrition-report.mjs
    node scripts/nutrition-report.mjs path/to/exported-menu.json

The extractor targets the quoted food and food_nutrient CSV fields of these two releases only. Check the generated src/data/usda.ts diff and run npm test before changing datasets. Each row keeps the version, source ID and description. The report counts every scheduled assignment on each calendar day, including repeats. It uses published estimates for imported versions. Review IDs are candidates, never additions to totals.

[INDB](https://www.anuvaad.org.in/indian-nutrient-databank/) and its [methods paper](https://doi.org/10.1016/j.cdnut.2024.103790) describe recipe calculations using several source tables including ICMR-NIN. The November 2024 workbook is downloadable. Separate permission for redistribution of the data was not established. No INDB or ICMR-NIN records are bundled.

## Owner workflow

1. Import the menu. The existing catalog resolves stable IDs, names and declared aliases. Saved reference choices persist across months in this browser. Use the optional review queue to check new candidates once per food. Save unmatched dishes even when nutrition is unknown.
2. Check the exact preparation and source description. A direct reference describes the same food. Approved equivalents are curated proxies, for example plain whole-milk yogurt for curd or vanilla for unspecified ice cream. A source weight is a calculation basis, never an SRM serving claim. Review the suitability of proxies before release. Avoid splitting composite menu lines or using a representative photo to assign nutrition.
3. To build a recipe, save each ingredient in the catalog first. Select the corresponding USDA reference or enter a documented source. Include its preparation in its source name. Use the raw or cooked selector only when that word appears in the source. Use as supplied for other documented states. Include retained oil, water and other edible ingredients as documented. Use 100% for already edible weights. Supply the recipe URL, cooked yield and portion grams. Sum each ingredient nutrient times edible grams divided by its source grams, then multiply by serving grams divided by cooked yield. No automatic retention factors or cooking-loss assumptions. One missing ingredient value leaves that nutrient unknown.
4. Review and export the version. Later catalog edits do not recalculate old diary entries. Personal label foods and saved measures travel only in the personal backup. A household unit requires your own grams per unit. Saved portions apply to that dish in detail, plate and quick logging. Editing a label affects future logs only.

For the archive browser smoke test, run npm run build:preview and npm run preview. With Chrome and playwright-core available, run node tests/nutrition-preview.cjs http://127.0.0.1:4173/ in another terminal. Screenshots are optional via the ART directory environment variable.

## Phase 10 additions

[Public Health England CoFID 2021](https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid), © Crown copyright. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). See src/data/cofid.ts for the two reviewed homemade equivalents from 1.3 Proximates (19-565 and 11-1081). Carbs omitted because of the different measurement basis. No AUSNUT records imported.

For a documented campus recipe, open the existing catalog dish, then Load an owner-reviewed SRM recipe. Supply a JSON object with dishId, portionNote (serving basis and review date), source ({name, url} with an HTTPS URL), and recipe ({servingGrams, cookedGrams, ingredients}). Each ingredient requires a sourced catalog dishId and grams, with optional ediblePercent and state (raw, cooked, as supplied). Use only approved records and public source links. Calculate, review the result and save. The file does not authenticate its author.
