# Data Ingestion Guide

## Purpose

This repo now separates:

- immutable raw source snapshots
- staged transformed outputs
- approved public dataset snapshots
- rejected or failed ingestion artifacts

The public Astro pages read only `data/approved/current.dataset.json`. Failed fetches, parser changes, and incomplete staging runs do not automatically affect the public site.

## Source selection standards

Prefer sources that are:

- official government datasets
- official transport authority pricing pages
- central-bank or public exchange-rate feeds
- legally reusable public data with clear attribution expectations

Do not ingest:

- proprietary competitor datasets
- sources with unclear reuse rules when the repo has no documented review
- values that cannot be tied back to a stored raw snapshot

## Legal and licensing checks

For every source registry entry capture:

- publisher
- public URL
- categories covered
- geographic coverage
- attribution requirement
- licence notes when known
- terms URL when known

If a licence or terms page has not been confirmed, store `null` rather than inventing a URL.

## Directory layout

`data/raw/<source-id>/<retrieval-date>/<run-id>/`
Original source snapshot plus retrieval metadata.

`data/staged/runs/<run-id>/`
Run record, normalized observations, validation output, diff, report, and approval summary.

`data/approved/current.dataset.json`
The only dataset the public website reads.

`data/approved/history/`
Backups of previously approved datasets.

`data/rejected/`
Reserved for rejected record payloads and parser failures.

`data/manual-imports/`
Reviewed local source snapshots used when a public page is inspectable but blocks scripted fetches in this environment.

## Adapter architecture

Each adapter lives under `scripts/data/adapters/` and owns:

- fetch strategy
- parser
- normalized observation mapping
- exchange-rate mapping when relevant
- transform notes

Implemented adapters:

- `nyc-census-quickfacts-v1`
- `mta-fares-v1`
- `ecb-eurofxref-v1`

## Raw snapshot policy

Raw snapshots are immutable once written. Each raw snapshot folder stores:

- original body content
- retrieval metadata
- source URL
- content hash
- parser id
- licence/attribution notes copied from the source registry

Do not edit raw files after retrieval. If the source changes, create a new run.

## Workflow

1. Bootstrap or confirm `data/approved/current.dataset.json`.
2. Fetch or import a raw snapshot:
   - `npm run data:fetch -- --source=<source-id>`
   - `npm run data:fetch -- --source=<source-id> --snapshotPath=<local-file>`
3. Transform the raw snapshot:
   - `npm run data:transform -- --run=<run-id>`
4. Validate staged output:
   - `npm run data:validate -- --run=<run-id>`
5. Review diff and anomaly report:
   - `npm run data:diff -- --run=<run-id>`
   - `npm run data:report -- --run=<run-id>`
6. Approve only after review:
   - `npm run data:approve -- --run=<run-id> --approvedBy=<name>`

## Approval workflow

Approval requires:

- an existing staged run
- a successful validation result
- a diff artifact

Approval will:

- back up the previous approved dataset
- append new observations or exchange-rate snapshots
- supersede replaced observations instead of deleting history
- record approver, run id, and approval date

## Rollback process

If an approved dataset must be rolled back:

1. Identify the last good file in `data/approved/history/`.
2. Copy it back to `data/approved/current.dataset.json`.
3. Rerun:
   - `npm run validate:data`
   - `npm test`
   - `npx astro check`
   - `npm run build`

## Anomaly rules

The current workflow flags, rather than auto-rejects:

- large price changes by category threshold
- currency changes
- duplicate staged observations
- value ranges outside configured bounds
- sharp record-count drops
- stale snapshots

Warnings appear in staged `normalized.json`, `diff.json`, and `report.json`.

## Manual snapshot workflow

Some public pages can be inspected but reject scripted fetches in this environment. In those cases:

1. Save a reviewed snapshot under `data/manual-imports/`.
2. Import it with `data:fetch -- --snapshotPath=...`.
3. Keep notes in the source registry explaining why a manual snapshot path is currently required.

## Updating exchange rates

Exchange rates come from approved ECB snapshots, not hardcoded constants.

- Public rendering never makes live network calls.
- The calculator uses the latest approved exchange-rate snapshot.
- Conversion metadata includes the rate date and source name.

## Adding a new source

1. Add the source metadata in `src/data/source-manifest.ts`.
2. Add or update the parser under `scripts/data/adapters/`.
3. Add fixtures under `tests/fixtures/ingestion/`.
4. Add tests for parsing, validation, diffing, and approval behavior.
5. Fetch or import a raw snapshot.
6. Run the staged workflow and review the report before approval.

## Debugging failed ingestion

Check these files in order:

- `data/raw/.../metadata.json`
- `data/staged/runs/<run-id>/run.json`
- `data/staged/runs/<run-id>/normalized.json`
- `data/staged/runs/<run-id>/validation.json`
- `data/staged/runs/<run-id>/diff.json`
- `data/staged/runs/<run-id>/report.json`

Common failure modes:

- source page changed markup
- raw snapshot is missing expected text
- a source blocks direct scripted fetches
- transformed records violate item or city mappings
- the staged output introduces large unexplained deltas

## Attribution requirements

If a source requires attribution, surface that in:

- source registry metadata
- city-page provenance details
- report output where relevant

Do not collapse attribution-required sources into an unlabeled generic source list.
