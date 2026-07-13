import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve } from 'node:path';
import { getAdapter } from './adapters/index.mjs';
import { sha256, writeJson } from './json.mjs';
import { getSourceById } from './registry.mjs';
import { initializeRunRecord, createRunId, getRawSnapshotDir, updateRunRecord } from './runs.mjs';

function contentTypeForPath(filePath) {
  const extension = extname(filePath).toLowerCase();
  if (extension === '.xml') return 'application/xml';
  if (extension === '.json') return 'application/json';
  return 'text/plain';
}

export async function fetchSourceSnapshot(sourceId, options = {}) {
  const source = await getSourceById(sourceId);
  const adapter = getAdapter(sourceId);
  const runId = createRunId(sourceId);
  const snapshot = options.snapshotPath
    ? {
        content: await readFile(resolve(process.cwd(), options.snapshotPath), 'utf8'),
        contentType: contentTypeForPath(options.snapshotPath),
      }
    : await adapter.fetchSnapshot({ source, runId });
  const contentHash = sha256(snapshot.content);
  const rawDir = resolve(getRawSnapshotDir(sourceId), runId);

  await mkdir(rawDir, { recursive: true });
  const bodyPath = resolve(rawDir, `body.${adapter.extension}`);
  await writeFile(bodyPath, snapshot.content, 'utf8');

  await writeJson(resolve(rawDir, 'metadata.json'), {
    runId,
    sourceId,
    fetchedAt: new Date().toISOString(),
    sourceUrl: source.url,
    contentType: snapshot.contentType,
    contentHash,
    parserId: adapter.parserId,
    licence: source.licence,
    attributionRequired: source.attributionRequired,
  });

  await initializeRunRecord({
    runId,
    sourceId,
    transformationVersion: adapter.parserId,
    contentHash,
    rawDirectory: rawDir,
  });

  await updateRunRecord(runId, (run) => ({
    ...run,
    recordsFetched: 1,
  }));

  return {
    runId,
    rawDir,
    bodyPath,
    contentHash,
  };
}
