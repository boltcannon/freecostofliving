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

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-tests-'));
for (const relativeFile of filesToTranspile) {
  await transpileModuleToFile(path.resolve(relativeFile), tempDir);
}

const approvedJsonSourcePath = path.resolve('data/approved/current.dataset.json');
const approvedJsonOutputPath = path.join(tempDir, 'data/approved/current.dataset.json');
await fs.mkdir(path.dirname(approvedJsonOutputPath), { recursive: true });
await fs.copyFile(approvedJsonSourcePath, approvedJsonOutputPath);

const costsModulePath = path.join(tempDir, 'src/lib/costs.mjs');
const { estimateBudget, convertCurrency, formatCurrency, getCityBySlug } = await import(`file:///${costsModulePath.replace(/\\/g, '/')}`);

test('estimateBudget calculates a consistent baseline for Mumbai', () => {
  const result = estimateBudget({
    citySlug: 'mumbai',
    currency: 'INR',
    householdType: 'single',
    adults: 1,
    children: 0,
    housingPreference: 'outside',
    lifestyleLevel: 'moderate',
    eatingOutFrequency: 'weekly',
    transportPreference: 'public',
    monthlyIncome: 90000,
  });

  assert.equal(result.monthlyCost, 63866);
  assert.equal(result.annualCost, result.monthlyCost * 12);
  assert.ok(result.recommendedSalary > result.monthlyCost);
  assert.equal(result.monthlySavings, 90000 - result.monthlyCost);
  assert.equal(Math.round(result.incomeSpent), Math.round((result.monthlyCost / 90000) * 100));
  assert.equal(result.affordability, 'Tight');
});

test('estimateBudget clamps invalid negative inputs to safe values', () => {
  const result = estimateBudget({
    citySlug: 'delhi',
    currency: 'INR',
    householdType: 'single',
    adults: -4,
    children: -2,
    housingPreference: 'outside',
    lifestyleLevel: 'budget',
    eatingOutFrequency: 'rarely',
    transportPreference: 'public',
    monthlyIncome: -1,
  });

  assert.equal(result.city.slug, 'delhi');
  assert.equal(result.affordability, 'Add income');
  assert.ok(result.monthlyCost > 0);
  assert.ok(result.breakdown.utilities > 0);
});

test('family car-based budget exceeds the single-person baseline', () => {
  const single = estimateBudget({
    citySlug: 'bengaluru',
    currency: 'INR',
    householdType: 'single',
    adults: 1,
    children: 0,
    housingPreference: 'outside',
    lifestyleLevel: 'moderate',
    eatingOutFrequency: 'weekly',
    transportPreference: 'public',
    monthlyIncome: 90000,
  });

  const family = estimateBudget({
    citySlug: 'bengaluru',
    currency: 'INR',
    householdType: 'family',
    adults: 2,
    children: 2,
    housingPreference: 'centre',
    lifestyleLevel: 'comfortable',
    eatingOutFrequency: 'frequently',
    transportPreference: 'car',
    monthlyIncome: 250000,
  });

  assert.ok(family.monthlyCost > single.monthlyCost);
  assert.ok(family.breakdown.housing > single.breakdown.housing);
  assert.ok(family.breakdown.transport > single.breakdown.transport);
});

test('currency conversion and formatting stay stable for supported currencies', () => {
  assert.ok(Math.abs(convertCurrency(1000, 'INR', 'USD') - 10.457947133539307) < 1e-9);
  assert.ok(Math.abs(convertCurrency(100, 'GBP', 'INR') - 12801.769600375015) < 1e-9);
  assert.equal(formatCurrency(730, 'GBP'), '\u00A3730');
  assert.equal(formatCurrency(1.6, 'GBP'), '\u00A31.60');
});

test('unknown city slugs throw instead of silently returning bad data', () => {
  assert.equal(getCityBySlug('missing-city'), undefined);
  assert.throws(() =>
    estimateBudget({
      citySlug: 'missing-city',
      currency: 'INR',
      householdType: 'single',
      adults: 1,
      children: 0,
      housingPreference: 'outside',
      lifestyleLevel: 'moderate',
      eatingOutFrequency: 'weekly',
      transportPreference: 'public',
      monthlyIncome: 50000,
    }),
  );
});
