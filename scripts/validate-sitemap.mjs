import fs from 'node:fs/promises';
import path from 'node:path';
import { indexableCitySlugs, indexableComparisonSlugs } from './site-publication.mjs';

const distDir = path.resolve('dist');
const candidates = ['sitemap-0.xml', 'sitemap-pages-0.xml'];
let sitemapPath = null;

for (const candidate of candidates) {
  const fullPath = path.join(distDir, candidate);
  try {
    await fs.stat(fullPath);
    sitemapPath = fullPath;
    break;
  } catch {}
}

if (!sitemapPath) {
  throw new Error('No generated sitemap XML file was found in dist/.');
}

const xml = await fs.readFile(sitemapPath, 'utf8');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const disallowedCityUrls = urls
  .map((url) => ({ url, pathname: new URL(url).pathname }))
  .filter((entry) => entry.pathname.startsWith('/cost-of-living/'))
  .filter((entry) => !indexableCitySlugs.some((slug) => entry.pathname === `/cost-of-living/${slug}/` || entry.pathname === `/cost-of-living/${slug}`))
  .map((entry) => entry.url);
const disallowedComparisonUrls = urls
  .map((url) => ({ url, pathname: new URL(url).pathname }))
  .filter((entry) => entry.pathname.startsWith('/compare/'))
  .filter((entry) => entry.pathname !== '/compare/' && entry.pathname !== '/compare')
  .filter((entry) => !indexableComparisonSlugs.some((slug) => entry.pathname === `/compare/${slug}/` || entry.pathname === `/compare/${slug}`))
  .map((entry) => entry.url);

if (disallowedCityUrls.length > 0 || disallowedComparisonUrls.length > 0) {
  console.error(JSON.stringify({ disallowedCityUrls, disallowedComparisonUrls }, null, 2));
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      sitemapPath: path.relative(process.cwd(), sitemapPath),
      urls: urls.length,
      indexableCitySlugs,
      indexableComparisonSlugs,
    },
    null,
    2,
  ),
);
