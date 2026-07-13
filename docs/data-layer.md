# Data Layer Guide

## Purpose

This project now uses a source-aware data layer designed to keep raw observations separate from derived cost guidance.

The public website reads the approved dataset snapshot at `data/approved/current.dataset.json`.
Raw ingestion, staging, approval, and rollback workflow details now live in `docs/data-ingestion.md`.

The seed dataset is intentionally small:

- Mumbai
- Bengaluru
- Delhi
- London
- New York

It is not comprehensive or authoritative. Some observations are verified from public sources, but many are still estimated or illustrative.

## Model overview

The normalized model is defined in `src/data/schema.ts`.

### Geographic entities

- `Country`
- `Region`
- `City`
- `Neighbourhood`

### Cost structure

- `ExpenseCategory`
- `ExpenseItem`
- `PriceObservation`
- `HouseholdProfile`
- `LifestyleProfile`
- `CostProfile`

### Provenance

Each `PriceObservation` includes:

- `sourceType`
- `sourceName`
- `sourceUrl`
- `observedAt`
- `lastVerifiedAt`
- `recordUpdatedAt`
- `sampleSize`
- `confidenceScore`
- `minValue`
- `maxValue`
- `medianValue`
- `currency`
- `notes`
- `verificationStatus`

## Raw versus derived

### Raw observations

Raw observations are values such as:

- rent
- groceries
- utilities
- transport
- internet
- healthcare
- dining
- salary context
- population context

### Derived values

These must not be stored as standalone source facts:

- monthly total
- annual total
- recommended salary
- potential savings
- affordability label
- household totals
- lifestyle totals
- currency-converted values

Derived values are calculated from raw observations and the shared formula layer in `src/lib/cost-formulas.ts`.

## Source hierarchy

The source registry lives in `src/data/source-manifest.ts`.

Priority order:

1. Government datasets
2. Official operator or institution pricing
3. Public datasets
4. Editorial estimates documented in methodology
5. Illustrative fallback values

High-confidence labels must not be shown unless the underlying mix really supports them.

## Confidence methodology

Confidence scoring lives in `src/data/quality.ts`.

The score considers:

- freshness
- source reliability
- sample size
- supporting observation count
- variance between min and max
- verification status
- completeness

Label thresholds:

- `High confidence`
- `Moderate confidence`
- `Limited confidence`
- `Illustrative estimate`

The system also caps confidence implicitly by checking the amount of verified support.

## Update workflow

1. Update source definitions in `src/data/source-manifest.ts` when a new public or editorial source is introduced.
2. Fetch or import a raw snapshot with the ingestion workflow.
3. Transform, validate, diff, and report on the staged run.
4. Approve only reviewed runs into `data/approved/current.dataset.json`.
5. Keep editorial city copy aligned with the new observation state.
6. Run:
   - `npm run validate:data`
   - `npm test`
   - `npx astro check`
   - `npm run build`
   - `npm run validate:links`

## How to add a city

1. Add a country and region only if they do not already exist.
2. Add the `City` record.
3. Add neighbourhood coverage entries.
4. Add city editorial content:
   - intro
   - tags
   - FAQ
   - contributor note
   - methodology note
   - comparison targets
5. Add observations for the supported expense items.
6. Make sure unsupported or missing items remain absent or explicitly unavailable instead of being guessed.
7. Run validation and tests.

## How to add an observation

Every new observation should include:

- a stable id
- a known city id
- a known item id
- a source id
- source metadata copied into the observation
- observed and verified dates
- confidence score
- range values where available
- verification status
- notes describing limitations

## How to mark estimated data

Use:

- `sourceType: "editorial_estimate"` when the figure is a documented internal estimate
- `verificationStatus: "estimated"` when it is modeled but meant as planning guidance
- `sourceType: "illustrative_fallback"` and `verificationStatus: "illustrative"` when the value only exists to keep the MVP usable and should not be read as factual

Do not label estimated data as verified.

## Stale-data detection

Validation rejects future dates.

Verified observations are considered stale if `lastVerifiedAt` is more than 365 days old relative to the current validation reference date.

Estimated and illustrative observations can remain older, but their quality score should fall accordingly.

## Publishing guardrails

The following must never be published as verified facts without stronger source support:

- editorial household totals
- modeled recommended salary values
- modeled potential savings values
- illustrative fallback prices
- unsupported city pages

When in doubt, keep the value estimated or unavailable.
