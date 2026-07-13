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

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-data-tests-'));
for (const relativeFile of filesToTranspile) {
  await transpileModuleToFile(path.resolve(relativeFile), tempDir);
}

const approvedJsonSourcePath = path.resolve('data/approved/current.dataset.json');
const approvedJsonOutputPath = path.join(tempDir, 'data/approved/current.dataset.json');
await fs.mkdir(path.dirname(approvedJsonOutputPath), { recursive: true });
await fs.copyFile(approvedJsonSourcePath, approvedJsonOutputPath);

const validationPath = path.join(tempDir, 'src/data/validation.mjs');
const catalogPath = path.join(tempDir, 'src/data/catalog.mjs');
const citiesPath = path.join(tempDir, 'src/data/cities.mjs');
const qualityPath = path.join(tempDir, 'src/data/quality.mjs');
const seedPath = path.join(tempDir, 'src/data/seed.mjs');
const costsPath = path.join(tempDir, 'src/lib/costs.mjs');

const { validateCostOfLivingDataset } = await import(`file:///${validationPath.replace(/\\/g, '/')}`);
const { costOfLivingDataset, citySnapshots, getCitySnapshotBySlug } = await import(`file:///${catalogPath.replace(/\\/g, '/')}`);
const { cities } = await import(`file:///${citiesPath.replace(/\\/g, '/')}`);
const { summarizeCityDataQuality } = await import(`file:///${qualityPath.replace(/\\/g, '/')}`);
const { seedDataset } = await import(`file:///${seedPath.replace(/\\/g, '/')}`);
const { estimateBudget } = await import(`file:///${costsPath.replace(/\\/g, '/')}`);

test('raw dataset validation succeeds for the five-city seed', () => {
  const validated = validateCostOfLivingDataset(seedDataset);
  assert.equal(validated.cities.length, 5);
  assert.equal(validated.sources.length >= 5, true);
  assert.equal(validated.observations.length > 50, true);
});

test('city adapter derives household totals and salary context instead of storing them raw', () => {
  const mumbai = cities.find((city) => city.slug === 'mumbai');
  assert.ok(mumbai);
  assert.equal(mumbai.salary.potentialSavings, Math.round(mumbai.salary.averageNet - mumbai.monthlyCosts.single));
  assert.equal(mumbai.monthlyCosts.student < mumbai.monthlyCosts.single, true);
  assert.equal(mumbai.monthlyCosts.single < mumbai.monthlyCosts.couple, true);
  assert.equal(mumbai.monthlyCosts.couple < mumbai.monthlyCosts.family, true);
});

test('household and lifestyle multipliers preserve expected ordering', () => {
  const london = getCitySnapshotBySlug('london');
  assert.ok(london);

  const single = estimateBudget({
    citySlug: 'london',
    currency: 'GBP',
    householdType: 'single',
    adults: 1,
    children: 0,
    housingPreference: 'outside',
    lifestyleLevel: 'moderate',
    eatingOutFrequency: 'weekly',
    transportPreference: 'public',
    monthlyIncome: 4000,
  });

  const comfortable = estimateBudget({
    citySlug: 'london',
    currency: 'GBP',
    householdType: 'single',
    adults: 1,
    children: 0,
    housingPreference: 'outside',
    lifestyleLevel: 'comfortable',
    eatingOutFrequency: 'frequently',
    transportPreference: 'mixed',
    monthlyIncome: 4000,
  });

  assert.ok(comfortable.monthlyCost > single.monthlyCost);
});

test('confidence scoring favors the stronger public-anchor city over weaker editorial cities', () => {
  const newYork = citySnapshots.find((city) => city.slug === 'new-york');
  const mumbai = citySnapshots.find((city) => city.slug === 'mumbai');
  assert.ok(newYork);
  assert.ok(mumbai);
  assert.ok(newYork.confidence.score > mumbai.confidence.score);
  assert.notEqual(newYork.confidence.label, 'High confidence');
});

test('missing-data handling exposes unsupported optional items instead of fabricating values', () => {
  const delhi = cities.find((city) => city.slug === 'delhi');
  assert.ok(delhi);
  assert.ok(delhi.missingItems.includes('Private preschool or equivalent'));
  assert.ok(delhi.missingItems.includes('Childcare, full time'));
  assert.ok(delhi.missingItems.includes('Gym membership'));
});

test('quality helper returns a bounded score and human-readable label', () => {
  const newYorkObservations = costOfLivingDataset.observations.filter((observation) => observation.cityId === 'new-york');
  const quality = summarizeCityDataQuality(newYorkObservations, costOfLivingDataset.items.length);
  assert.ok(quality.score >= 0 && quality.score <= 1);
  assert.ok(['High confidence', 'Moderate confidence', 'Limited confidence', 'Illustrative estimate'].includes(quality.label));
});

test('invalid future observation dates fail validation', () => {
  const brokenDataset = {
    ...seedDataset,
    observations: [
      ...seedDataset.observations.slice(0, -1),
      {
        ...seedDataset.observations.at(-1),
        id: 'broken-observation',
        observedAt: '2099-01-01',
      },
    ],
  };

  assert.throws(() => validateCostOfLivingDataset(brokenDataset));
});
