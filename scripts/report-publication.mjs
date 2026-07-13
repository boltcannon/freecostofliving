import { cityPublications, indexableComparisonSlugs } from './site-publication.mjs';

const output = {
  generatedAt: new Date().toISOString(),
  cities: cityPublications,
  indexableComparisons: indexableComparisonSlugs,
};

console.log(JSON.stringify(output, null, 2));
