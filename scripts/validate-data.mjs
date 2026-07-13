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

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-validate-'));

for (const relativeFile of filesToTranspile) {
  await transpileModuleToFile(path.resolve(relativeFile), tempDir);
}

const approvedJsonSourcePath = path.resolve('data/approved/current.dataset.json');
const approvedJsonOutputPath = path.join(tempDir, 'data/approved/current.dataset.json');
await fs.mkdir(path.dirname(approvedJsonOutputPath), { recursive: true });
await fs.copyFile(approvedJsonSourcePath, approvedJsonOutputPath);

const catalogModulePath = path.join(tempDir, 'src/data/catalog.mjs');
const citiesModulePath = path.join(tempDir, 'src/data/cities.mjs');
const publicationModulePath = path.join(tempDir, 'src/data/publication.mjs');

const { costOfLivingDataset, citySnapshots } = await import(`file:///${catalogModulePath.replace(/\\/g, '/')}`);
const { cities } = await import(`file:///${citiesModulePath.replace(/\\/g, '/')}`);
const { evaluateAllCityPublications, evaluateComparisonPublications } = await import(`file:///${publicationModulePath.replace(/\\/g, '/')}`);
const cityPublications = evaluateAllCityPublications(costOfLivingDataset);
const comparisonPublications = evaluateComparisonPublications(costOfLivingDataset, cityPublications);

const output = {
  generatedAt: costOfLivingDataset.generatedAt,
  cities: costOfLivingDataset.cities.length,
  observations: costOfLivingDataset.observations.length,
  exchangeRateSnapshots: costOfLivingDataset.exchangeRates.length,
  sources: costOfLivingDataset.sources.length,
  supportedCityPages: cities.length,
  publicationStates: cityPublications.map((entry) => ({
    cityId: entry.cityId,
    state: entry.state,
    indexable: entry.indexable,
  })),
  comparisonStates: comparisonPublications.map((entry) => ({
    slug: entry.slug,
    state: entry.state,
    indexable: entry.indexable,
  })),
  confidenceLabels: citySnapshots.map((city) => ({
    city: city.name,
    label: city.confidence.label,
    score: Number(city.confidence.score.toFixed(2)),
    missingItems: city.missingItems.length,
  })),
};

console.log(JSON.stringify(output, null, 2));
