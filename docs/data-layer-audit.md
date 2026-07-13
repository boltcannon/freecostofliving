# Current Data-Layer Audit

## Scope reviewed

- `src/data/cities.ts`
- `src/data/validation.ts`
- `src/lib/costs.ts`
- Components and pages that read city data directly

## Problems found before refactoring

1. One file mixed geography, editorial content, raw prices, derived household totals, calculator defaults, and SEO-facing copy.
2. `monthlyCosts`, `lifestyleRanges`, `recommended`, and `potentialSavings` were stored directly even though they are formula outputs.
3. Raw values and derived values were not distinguishable in the UI or code.
4. No observation-level provenance existed for rent, groceries, transport, utilities, salary, or other numeric fields.
5. Currency support was hardcoded to three codes with no source metadata for rates or pricing.
6. Validation only checked page-oriented city objects, not raw observations, provenance, future dates, stale data, or duplicate observations.
7. The calculator depended on page-shaped city objects rather than a normalized cost model.
8. City pages treated illustrative values like stable data because there was no structured verification state below them.
9. Data duplication was high:
   - rent values existed once in `rent` and again in `detailTables`
   - grocery and utility values existed once in `budgetEssentials` and again in `detailTables`
   - salary guidance values were stored both as raw-looking values and derived-looking values
10. Unsupported domains such as education, childcare, and fitness had no model representation, which made missing-data handling impossible.
11. Source notes were broad page-level paragraphs, not machine-readable provenance records.
12. Quality language such as “confidence” and “freshness” was present in copy, but not backed by a scoring system.

## Refactor direction

- Normalize geography, items, observations, sources, and editorial content.
- Validate seed data at build/import time.
- Keep route and component contracts stable with a compatibility adapter.
- Derive totals and salary guidance from raw observations instead of storing them directly.
- Expose confidence, ranges, source mix, and missing-data states without redesigning the Astro MPA.
