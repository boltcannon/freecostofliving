import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { writeJson } from './data/json.mjs';
import { approvedDatasetPath } from './data/dataset.mjs';

const filesToTranspile = [
  'src/data/schema.ts',
  'src/data/source-manifest.ts',
  'src/data/seed.ts',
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
    return `from ${quote}${specifier}.mjs${quote}`;
  });

  await fs.writeFile(outputPath, rewrittenImports, 'utf8');
  return outputPath;
}

const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'fcol-bootstrap-'));

for (const relativeFile of filesToTranspile) {
  await transpileModuleToFile(path.resolve(relativeFile), tempDir);
}

const seedModulePath = path.join(tempDir, 'src/data/seed.mjs');
const { seedDataset } = await import(`file:///${seedModulePath.replace(/\\/g, '/')}`);
await writeJson(approvedDatasetPath(), seedDataset);

console.log(JSON.stringify({ approvedDatasetPath: approvedDatasetPath(), datasetVersion: seedDataset.datasetVersion }, null, 2));
