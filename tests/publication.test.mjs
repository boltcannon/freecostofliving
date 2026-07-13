import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';

const filesToTranspile = [
  'src/data/schema.ts',
  'src/data/source-manifest.ts',
  'src/data/seed.ts',
  'src/data/published-dataset.ts',
  'src/data/publication.ts',
  'src/data/validation.ts',
  'src/data/quality.ts',
  'src/data/catalog.ts',
  'src/data/cities.ts',
  'src/lib/cost-formulas.ts',
  'src/lib/exchange-rates.ts',
  'src/lib/costs.ts',
];

async function transpileModuleToFile(sourcePath, outRoot) {
  const source = await fs.readFile(sourcePath, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ES2022,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: sourcePath,
  });

  const relativeSourcePath = path.relative(path.resolve('.'), sourcePath);
  const outputPath = path.join(outRoot, relativeSourcePath.replace(/\.ts$/, '.mjs'));
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  const rewrittenImports = output.outputText.replace(/from\s+(['"])(\.\.?(?:\/[^'"]+)*)\1/g, (_match, quote, specifier) => {
    if (specifier.endsWith('.json')) {
      return `from ${quote}${specifier}${quote}`;
    }
    return `from ${quote}${specifier}.mjs${quote}`;
  });

  await fs.writeFile(outputPath, rewrittenImports, 'utf8');
  return outputPath;
}

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-publication-tests-'));
for (const relativeFile of filesToTranspile) {
  await transpileModuleToFile(path.resolve(relativeFile), tempDir);
}

const approvedJsonSourcePath = path.resolve('data/approved/current.dataset.json');
const approvedJsonOutputPath = path.join(tempDir, 'data/approved/current.dataset.json');
await fs.mkdir(path.dirname(approvedJsonOutputPath), { recursive: true });
await fs.copyFile(approvedJsonSourcePath, approvedJsonOutputPath);

const publicationModulePath = path.join(tempDir, 'src/data/publication.mjs');
const catalogModulePath = path.join(tempDir, 'src/data/catalog.mjs');
const citiesModulePath = path.join(tempDir, 'src/data/cities.mjs');

const { evaluateAllCityPublications, evaluateComparisonPublications } = await import(`file:///${publicationModulePath.replace(/\\/g, '/')}`);
const { costOfLivingDataset } = await import(`file:///${catalogModulePath.replace(/\\/g, '/')}`);
const { cities, featuredComparisons, previewComparisons } = await import(`file:///${citiesModulePath.replace(/\\/g, '/')}`);

test('publication evaluator keeps every current city out of indexable status until thresholds are met', () => {
  const publications = evaluateAllCityPublications(costOfLivingDataset);
  assert.equal(publications.length, costOfLivingDataset.cities.length);
  assert.equal(publications.some((entry) => entry.indexable), false);
  assert.equal(publications.every((entry) => entry.publicPage), true);
});

test('comparison publication evaluator blocks SEO pages when no pair is fully indexable', () => {
  const cityPublications = evaluateAllCityPublications(costOfLivingDataset);
  const comparisons = evaluateComparisonPublications(costOfLivingDataset, cityPublications);
  assert.equal(comparisons.some((entry) => entry.indexable), false);
  assert.equal(featuredComparisons.length, 0);
  assert.ok(previewComparisons.length >= 1);
});

test('derived transport observations keep traceability to assumptions and raw anchors', () => {
  const derivedTransport = costOfLivingDataset.observations.find(
    (observation) => observation.cityId === 'bengaluru' && observation.itemId === 'transport_monthly_pass',
  );
  assert.ok(derivedTransport);
  assert.equal(derivedTransport.verificationStatus, 'derived');
  assert.deepEqual(derivedTransport.derivedFromObservationIds, ['bengaluru-transport_single_trip_fare']);
  assert.ok((derivedTransport.assumptionIds ?? []).length >= 3);
});

test('public city export hides blocked or draft entries but preserves preview pages', () => {
  assert.equal(cities.length, costOfLivingDataset.cities.length);
  assert.ok(cities.every((city) => city.publication.noindex));
});

test('publication thresholds now use category-specific freshness and mandatory floors', () => {
  const thresholds = costOfLivingDataset.publicationThresholds;
  assert.equal(thresholds.categoryThresholds.find((entry) => entry.key === 'transport')?.maximumAgeDays, 180);
  assert.equal(thresholds.categoryThresholds.find((entry) => entry.key === 'utilities')?.maximumAgeDays, 365);
  assert.ok(thresholds.mandatoryCategoriesForIndexable.includes('rent'));
  assert.ok(thresholds.mandatoryCategoriesForIndexable.includes('income'));
  assert.equal(thresholds.categoryConfidenceFloors.rent, 0.58);
});

test('Bengaluru remains review-required because rent still fails the mandatory confidence floor', () => {
  const publication = evaluateAllCityPublications(costOfLivingDataset).find((entry) => entry.cityId === 'bengaluru');
  assert.ok(publication);
  assert.equal(publication.state, 'authoritative-review-required');
  assert.ok(publication.mandatoryCategoryFailures.some((entry) => entry.includes('Rent')));
  assert.equal(publication.indexable, false);
});

test('Bengaluru grocery baskets are versioned and support both vegetarian and mixed diets', () => {
  const baskets = costOfLivingDataset.groceryBaskets.filter((entry) => entry.cityId === 'bengaluru');
  assert.equal(baskets.length, 2);
  assert.deepEqual(
    baskets.map((entry) => entry.dietaryProfile).sort(),
    ['mixed', 'vegetarian'],
  );
  assert.ok(baskets.every((basket) => basket.items.length >= 9));
});

test('Bengaluru utility profiles are explicit about source-backed components', () => {
  const profiles = costOfLivingDataset.utilityProfiles.filter((entry) => entry.cityId === 'bengaluru');
  assert.equal(profiles.length, 3);
  assert.ok(profiles.every((profile) => profile.components.some((component) => component.sourceId === 'bwssb-water-tariff-2025')));
  assert.ok(profiles.every((profile) => profile.components.some((component) => component.key === 'mobile')));
});
