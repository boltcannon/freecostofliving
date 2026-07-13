import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { detectObservationAnomalies } from './anomalies.mjs';
import { getAdapter } from './adapters/index.mjs';
import { loadApprovedDataset } from './dataset.mjs';
import { readJson, writeJson } from './json.mjs';
import { getSourceById } from './registry.mjs';
import { updateRunRecord } from './runs.mjs';
import { runRoot } from './paths.mjs';

export async function transformRun(runId) {
  const runDirectory = runRoot(runId);
  const runRecord = await readJson(resolve(runDirectory, 'run.json'));
  const source = await getSourceById(runRecord.sourceId);
  const adapter = getAdapter(runRecord.sourceId);
  const rawDir = runRecord.rawDirectory;
  const bodyPath = resolve(rawDir, `body.${adapter.extension}`);
  const metadataPath = resolve(rawDir, 'metadata.json');
  const [content, metadata, approvedDataset] = await Promise.all([
    readFile(bodyPath, 'utf8'),
    readJson(metadataPath),
    loadApprovedDataset(),
  ]);

  const transformed = adapter.transformSnapshot({
    content,
    runId,
    approvedDataset,
    contentHash: metadata.contentHash,
  });

  const anomalies = detectObservationAnomalies({
    approvedDataset,
    stagedObservations: transformed.observations,
    sourceId: runRecord.sourceId,
    sourceRetrievedAt: metadata.fetchedAt?.slice(0, 10) ?? null,
  });

  const stagedPayload = {
    runId,
    sourceId: runRecord.sourceId,
    transformedAt: new Date().toISOString(),
    parserId: adapter.parserId,
    sourceUrl: source.url,
    contentHash: metadata.contentHash,
    observations: transformed.observations,
    exchangeRates: transformed.exchangeRates,
    anomalies,
    rejected: transformed.rejected,
    transformNotes: transformed.transformNotes,
  };

  await writeJson(resolve(runDirectory, 'normalized.json'), stagedPayload);

  await updateRunRecord(runId, (run) => ({
    ...run,
    completedAt: new Date().toISOString(),
    status: 'transformed',
    recordsAccepted: transformed.observations.length + transformed.exchangeRates.length,
    recordsRejected: transformed.rejected.length,
  }));

  return stagedPayload;
}
