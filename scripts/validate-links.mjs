import fs from 'node:fs/promises';
import path from 'node:path';

const distDir = new URL('../dist/', import.meta.url);
const distPath =
  distDir.pathname.startsWith('/') && /^[A-Za-z]:/.test(distDir.pathname.slice(1))
    ? distDir.pathname.slice(1)
    : distDir.pathname;

async function collectHtmlFiles(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) return collectHtmlFiles(fullPath);
      return entry.name.endsWith('.html') ? [fullPath] : [];
    }),
  );
  return files.flat();
}

function normalizeHref(href) {
  if (!href || href.startsWith('http') || href.startsWith('mailto:') || href.startsWith('tel:')) {
    return null;
  }

  const decodedHref = href.replaceAll('&amp;', '&');
  const [pathnameWithQuery] = decodedHref.split('#');
  const [pathname] = pathnameWithQuery.split('?');
  return pathname || '/';
}

async function routeExists(pathname) {
  const normalized = pathname.startsWith('/') ? pathname.slice(1) : pathname;
  const targetDir = path.join(distPath, normalized);
  const targetFile = path.join(distPath, normalized);

  const possibilities = [
    path.join(targetDir, 'index.html'),
    path.join(targetFile, 'index.html'),
    path.join(distPath, normalized),
  ];

  for (const candidate of possibilities) {
    try {
      const stat = await fs.stat(candidate);
      if (stat.isFile()) return true;
    } catch {}
  }

  if (pathname === '/') {
    try {
      await fs.stat(path.join(distPath, 'index.html'));
      return true;
    } catch {}
  }

  return false;
}

const htmlFiles = await collectHtmlFiles(distPath);
const errors = [];

for (const file of htmlFiles) {
  const html = await fs.readFile(file, 'utf8');
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);

  for (const href of hrefs) {
    const normalized = normalizeHref(href);
    if (!normalized) continue;
    if (!(await routeExists(normalized))) {
      errors.push(`${path.relative(distPath, file)} -> missing ${normalized}`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exit(1);
}

console.log(`Validated ${htmlFiles.length} HTML files with no broken internal links.`);
