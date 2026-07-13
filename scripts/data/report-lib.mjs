import { resolve } from 'node:path';
import { readJson, writeJson } from './json.mjs';
import { runRoot } from './paths.mjs';

export async function reportRun(runId) {
  const normalized = await readJson(resolve(runRoot(runId), 'normalized.json'));
  const validation = await readJson(resolve(runRoot(runId), 'validation.json'));
  const diff = await readJson(resolve(runRoot(runId), 'diff.json'));

  const report = {
    runId,
    generatedAt: new Date().toISOString(),
    sourceId: normalized.sourceId,
    acceptedRecords: normalized.observations.length + normalized.exchangeRates.length,
    rejectedRecords: normalized.rejected.length,
    anomalyCount: normalized.anomalies.length,
    valid: validation.valid,
    diffSummary: diff.summary,
    anomalies: normalized.anomalies,
    transformNotes: normalized.transformNotes,
    validationErrors: validation.errors,
  };

  await writeJson(resolve(runRoot(runId), 'report.json'), report);
  return report;
}
