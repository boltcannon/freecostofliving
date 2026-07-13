# Bengaluru Rent Gap Report

Generated from the existing implementation before the rent workflow changes on 2026-07-13.

## Current rent observations

- `rent_one_bedroom_center`: `32000 INR` on `bengaluru-center`
- `rent_one_bedroom_outside`: `20000 INR` on `bengaluru-outside`
- `rent_two_bedroom_center`: `52000 INR` on `bengaluru-center`
- `rent_two_bedroom_outside`: `31000 INR` on `bengaluru-outside`
- `rent_three_bedroom_center`: `78000 INR` on `bengaluru-center`
- `rent_three_bedroom_outside`: `48000 INR` on `bengaluru-outside`
- `rent_shared_housing`: `12000 INR` on `bengaluru-citywide`

## Problems found

- All Bengaluru rent observations are generic editorial estimates in the approved dataset, not neighbourhood-backed reviewed evidence.
- No current rent record stores property type, furnishing status, occupancy type, maintenance, or deposit separation.
- The current `bengaluru-center` and `bengaluru-outside` neighbourhoods are broad placeholders rather than evidence-backed micro-markets.
- No city-level rent weighting model is documented for Bengaluru.
- No approved evidence records link visible rent values to minimum, median, and maximum neighbourhood observations.
- No batch workflow exists yet for manual collection, validation, review, reporting, and approval of rent evidence.
- Duplicate and outlier handling for rent is currently mixed into generic anomaly checks instead of segment-aware rent logic.
- Calculator housing logic currently relies on hardcoded bedroom-tier selection in [src/lib/cost-formulas.ts](D:/freecostofliving.com/src/lib/cost-formulas.ts).
- Calculator inputs do not yet express furnishing preference or location tier, and neighbourhood precision is not available.
- The Bengaluru city page explains that rent is weak, but it cannot yet show observation counts, neighbourhood ranges, or rent methodology backed by approved evidence.

## Publication impact

- Bengaluru remains blocked at `authoritative-review-required`.
- The single mandatory publication failure is still `Rent`.
- No approved rent evidence currently supports sitemap inclusion or removal of `noindex`.
