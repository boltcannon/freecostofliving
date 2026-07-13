import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import dataset from '../data/approved/current.dataset.json' with { type: 'json' };

const filesToTranspile = [
  'src/data/schema.ts',
  'src/data/quality.ts',
  'src/data/publication.ts',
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

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-site-publication-'));
for (const relativeFile of filesToTranspile) {
  await transpileModuleToFile(path.resolve(relativeFile), tempDir);
}

const publicationModulePath = path.join(tempDir, 'src/data/publication.mjs');
const { evaluateAllCityPublications } = await import(`file:///${publicationModulePath.replace(/\\/g, '/')}`);

export const cityPublications = evaluateAllCityPublications(dataset).map((entry) => ({
  cityId: entry.cityId,
  slug: dataset.cities.find((city) => city.id === entry.cityId)?.slug ?? entry.cityId,
  state: entry.state,
  publicPage: entry.publicPage,
  indexable: entry.indexable,
  mandatoryFailures: entry.mandatoryCategoryFailures,
  categorySummaries: entry.categorySummaries,
}));

export const indexableCitySlugs = cityPublications.filter((entry) => entry.indexable).map((entry) => entry.slug);
export const publicCitySlugs = cityPublications.filter((entry) => entry.publicPage).map((entry) => entry.slug);
export const indexableComparisonSlugs = dataset.featuredComparisons
  .filter((comparison) => {
    const from = cityPublications.find((entry) => entry.cityId === comparison.from);
    const to = cityPublications.find((entry) => entry.cityId === comparison.to);
    return from?.indexable && to?.indexable;
  })
  .map((comparison) => comparison.slug);

export function sitemapFilter(page) {
  const url = new URL(page);

  if (url.pathname.startsWith('/cost-of-living/')) {
    const slug = url.pathname.split('/').filter(Boolean).at(-1);
    return indexableCitySlugs.includes(slug);
  }

  if (url.pathname.startsWith('/compare/')) {
    const slug = url.pathname.split('/').filter(Boolean).at(-1);
    return slug === 'compare' ? true : indexableComparisonSlugs.includes(slug);
  }

  return true;
}
