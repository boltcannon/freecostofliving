import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const repoRoot = path.resolve('.');
const approvedDatasetPath = path.join(repoRoot, 'data', 'approved', 'current.dataset.json');
const ecbFixturePath = path.join(repoRoot, 'tests', 'fixtures', 'ingestion', 'ecb-eurofxref.xml');
const mtaFixturePath = path.join(repoRoot, 'tests', 'fixtures', 'ingestion', 'mta-fares.html');
const censusFixturePath = path.join(repoRoot, 'tests', 'fixtures', 'ingestion', 'us-census-nyc-quickfacts.txt');
const bmrclFixturePath = path.join(repoRoot, 'tests', 'fixtures', 'ingestion', 'bmrcl-fare-rules.txt');

async function makeWorkspace(options = {}) {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-ingestion-'));
  await fs.mkdir(path.join(tempDir, 'data', 'approved'), { recursive: true });
  const dataset = JSON.parse(await fs.readFile(approvedDatasetPath, 'utf8'));
  const nextDataset = typeof options.mutateDataset === 'function' ? options.mutateDataset(dataset) : dataset;
  await fs.writeFile(
    path.join(tempDir, 'data', 'approved', 'current.dataset.json'),
    `${JSON.stringify(nextDataset, null, 2)}\n`,
    'utf8',
  );
  return tempDir;
}

async function importWithWorkspace(relativePath, workspace) {
  process.env.FCOL_DATA_WORKSPACE = workspace;
  const fileUrl = pathToFileURL(path.join(repoRoot, relativePath));
  fileUrl.searchParams.set('workspace', workspace);
  return import(fileUrl.href);
}

test('adapter registry exposes the supported verified ingestion sources', async () => {
  const { listAdapterSourceIds } = await import(pathToFileURL(path.join(repoRoot, 'scripts', 'data', 'adapters', 'index.mjs')).href);
  assert.deepEqual(listAdapterSourceIds().sort(), ['bmrcl-official-2026', 'ecb-eurofxref-daily', 'mta-fares-2026', 'us-census-nyc-quickfacts-2025']);
});

test('ECB adapter transformation is deterministic for the same snapshot', async () => {
  const { ecbEuroFxRefAdapter } = await import(pathToFileURL(path.join(repoRoot, 'scripts', 'data', 'adapters', 'ecb-eurofxref.mjs')).href);
  const content = await fs.readFile(ecbFixturePath, 'utf8');

  const first = ecbEuroFxRefAdapter.transformSnapshot({
    content,
    runId: 'fixture-run',
    contentHash: 'fixture-hash',
  });

  const second = ecbEuroFxRefAdapter.transformSnapshot({
    content,
    runId: 'fixture-run',
    contentHash: 'fixture-hash',
  });

  assert.deepEqual(first, second);
});

test('raw snapshot hashing stays stable', async () => {
  const { sha256 } = await import(pathToFileURL(path.join(repoRoot, 'scripts', 'data', 'json.mjs')).href);
  const content = await fs.readFile(ecbFixturePath, 'utf8');
  assert.equal(sha256(content), sha256(content));
});

test('invalid MTA payloads fail the adapter contract', async () => {
  const { mtaFaresAdapter } = await import(pathToFileURL(path.join(repoRoot, 'scripts', 'data', 'adapters', 'mta-fares.mjs')).href);
  assert.throws(() => {
    mtaFaresAdapter.transformSnapshot({ content: '<html></html>', runId: 'bad-run' });
  });
});

test('BMRCL manual snapshot transformation preserves raw fare and derived monthly traceability', async () => {
  const { bmrclFareRulesAdapter } = await import(pathToFileURL(path.join(repoRoot, 'scripts', 'data', 'adapters', 'bmrcl-fare-rules.mjs')).href);
  const content = await fs.readFile(bmrclFixturePath, 'utf8');
  const transformed = bmrclFareRulesAdapter.transformSnapshot({ content, runId: 'fixture-run' });
  const rawFare = transformed.observations.find((entry) => entry.itemId === 'transport_single_trip_fare');
  const monthly = transformed.observations.find((entry) => entry.itemId === 'transport_monthly_pass');

  assert.equal(rawFare.medianValue, 50);
  assert.equal(rawFare.verificationStatus, 'verified');
  assert.equal(monthly.verificationStatus, 'derived');
  assert.deepEqual(monthly.derivedFromObservationIds, ['bengaluru-transport-single-trip-fixture-run']);
});

test('ECB workflow keeps staging isolated until approval and then updates approved exchange rates', async () => {
  const workspace = await makeWorkspace({
    mutateDataset(dataset) {
      return {
        ...dataset,
        exchangeRates: [],
      };
    },
  });
  const { fetchSourceSnapshot } = await importWithWorkspace('scripts/data/fetch-lib.mjs', workspace);
  const { transformRun } = await importWithWorkspace('scripts/data/transform-lib.mjs', workspace);
  const { validateRun } = await importWithWorkspace('scripts/data/validate-lib.mjs', workspace);
  const { diffRun } = await importWithWorkspace('scripts/data/diff-lib.mjs', workspace);
  const { reportRun } = await importWithWorkspace('scripts/data/report-lib.mjs', workspace);
  const { approveRun } = await importWithWorkspace('scripts/data/approve-lib.mjs', workspace);
  const { loadApprovedDataset } = await importWithWorkspace('scripts/data/dataset.mjs', workspace);

  const beforeApproval = await loadApprovedDataset();
  const initialVersion = beforeApproval.datasetVersion;
  assert.equal(beforeApproval.exchangeRates.length, 0);

  const fetched = await fetchSourceSnapshot('ecb-eurofxref-daily', { snapshotPath: ecbFixturePath });
  await transformRun(fetched.runId);
  await validateRun(fetched.runId);
  const diff = await diffRun(fetched.runId);
  const report = await reportRun(fetched.runId);

  assert.equal(diff.summary.newExchangeRateSnapshots, 1);
  assert.equal(report.valid, true);

  const stillUnapproved = await loadApprovedDataset();
  assert.equal(stillUnapproved.datasetVersion, initialVersion);

  await approveRun(fetched.runId, 'test-suite');
  const afterApproval = await loadApprovedDataset();
  assert.notEqual(afterApproval.datasetVersion, initialVersion);
  assert.equal(afterApproval.exchangeRates.length, 1);
});

test('MTA approval supersedes the previous approved observation instead of deleting history', async () => {
  const workspace = await makeWorkspace();
  const { fetchSourceSnapshot } = await importWithWorkspace('scripts/data/fetch-lib.mjs', workspace);
  const { transformRun } = await importWithWorkspace('scripts/data/transform-lib.mjs', workspace);
  const { validateRun } = await importWithWorkspace('scripts/data/validate-lib.mjs', workspace);
  const { diffRun } = await importWithWorkspace('scripts/data/diff-lib.mjs', workspace);
  const { approveRun } = await importWithWorkspace('scripts/data/approve-lib.mjs', workspace);
  const { loadApprovedDataset } = await importWithWorkspace('scripts/data/dataset.mjs', workspace);

  const fetched = await fetchSourceSnapshot('mta-fares-2026', { snapshotPath: mtaFixturePath });
  await transformRun(fetched.runId);
  await validateRun(fetched.runId);
  const diff = await diffRun(fetched.runId);

  assert.equal(diff.summary.changedObservations, 1);

  await approveRun(fetched.runId, 'test-suite');
  const dataset = await loadApprovedDataset();
  const related = dataset.observations.filter(
    (entry) =>
      entry.cityId === 'new-york' &&
      entry.itemId === 'transport_monthly_pass' &&
      entry.sourceId === 'mta-fares-2026',
  );

  assert.equal(related.length, 2);
  assert.equal(related.filter((entry) => entry.supersededAt == null).length, 1);
  assert.equal(related.filter((entry) => entry.supersededAt != null).length, 1);
});

test('Census workflow preserves geographic mapping and produces no validation errors from the manual snapshot path', async () => {
  const workspace = await makeWorkspace();
  const { fetchSourceSnapshot } = await importWithWorkspace('scripts/data/fetch-lib.mjs', workspace);
  const { transformRun } = await importWithWorkspace('scripts/data/transform-lib.mjs', workspace);
  const { validateRun } = await importWithWorkspace('scripts/data/validate-lib.mjs', workspace);
  const { readJson } = await importWithWorkspace('scripts/data/json.mjs', workspace);
  const { runRoot } = await importWithWorkspace('scripts/data/paths.mjs', workspace);

  const fetched = await fetchSourceSnapshot('us-census-nyc-quickfacts-2025', { snapshotPath: censusFixturePath });
  await transformRun(fetched.runId);
  const validation = await validateRun(fetched.runId);
  const normalized = await readJson(path.join(runRoot(fetched.runId), 'normalized.json'));
  const population = normalized.observations.find((entry) => entry.itemId === 'population_estimate');

  assert.equal(validation.valid, true);
  assert.equal(population.cityId, 'new-york');
  assert.equal(population.medianValue, 8584629);
});

test('anomaly detection flags oversized category changes', async () => {
  const { detectObservationAnomalies } = await import(pathToFileURL(path.join(repoRoot, 'scripts', 'data', 'anomalies.mjs')).href);
  const approvedDataset = JSON.parse(await fs.readFile(approvedDatasetPath, 'utf8'));
  const anomalies = detectObservationAnomalies({
    approvedDataset,
    sourceId: 'editorial-model-2026',
    sourceRetrievedAt: '2026-07-13',
    stagedObservations: [
      {
        ...approvedDataset.observations.find((entry) => entry.cityId === 'mumbai' && entry.itemId === 'rent_one_bedroom_center'),
        id: 'test-anomaly',
        medianValue: 130000,
      },
    ],
  });

  assert.equal(anomalies.some((entry) => entry.type === 'large_price_change'), true);
});
