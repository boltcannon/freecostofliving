import { resolve } from 'node:path';
import { backupApprovedDataset, loadApprovedDataset, saveApprovedDataset } from './dataset.mjs';
import { readJson, writeJson } from './json.mjs';
import { updateRunRecord } from './runs.mjs';
import { runRoot } from './paths.mjs';

function sameObservationIdentity(left, right) {
  return (
    left.cityId === right.cityId &&
    (left.neighbourhoodId ?? null) === (right.neighbourhoodId ?? null) &&
    left.itemId === right.itemId &&
    left.sourceId === right.sourceId
  );
}

export async function approveRun(runId, approvedBy = 'codex') {
  const [approvedDataset, staged, validation, diff] = await Promise.all([
    loadApprovedDataset(),
    readJson(resolve(runRoot(runId), 'normalized.json')),
    readJson(resolve(runRoot(runId), 'validation.json')),
    readJson(resolve(runRoot(runId), 'diff.json')),
  ]);

  if (!validation.valid) {
    throw new Error(`Run ${runId} cannot be approved because validation failed.`);
  }

  const previousVersion = approvedDataset.datasetVersion;
  const approvalDate = '2026-07-13';
  const nextVersion = `${approvalDate}-${runId}`;

  await backupApprovedDataset(previousVersion);

  const nextObservations = approvedDataset.observations.map((observation) => ({ ...observation }));

  for (const incoming of staged.observations) {
    const previous = nextObservations.find(
      (existing) => existing.supersededAt == null && sameObservationIdentity(existing, incoming),
    );

    if (previous) {
      previous.supersededAt = approvalDate;
    }

    nextObservations.push({
      ...incoming,
      approvalDate,
      datasetVersion: nextVersion,
      previousObservationId: previous?.id ?? null,
      supersededAt: null,
    });
  }

  const nextExchangeRates = approvedDataset.exchangeRates
    .filter((snapshot) => !staged.exchangeRates.some((incoming) => incoming.sourceId === snapshot.sourceId && incoming.rateDate === snapshot.rateDate))
    .concat(
      staged.exchangeRates.map((snapshot) => ({
        ...snapshot,
        ingestionRunId: runId,
      })),
    );

  const nextDataset = {
    ...approvedDataset,
    datasetVersion: nextVersion,
    generatedAt: approvalDate,
    approval: {
      approvedAt: approvalDate,
      approvedBy,
      runId,
      notes: `Approved after validation and diff review. ${diff.summary.changedObservations} changed observations, ${diff.summary.newObservations} new observations.`,
    },
    observations: nextObservations,
    exchangeRates: nextExchangeRates,
  };

  await saveApprovedDataset(nextDataset);

  const approvalSummary = {
    runId,
    approvedBy,
    approvalDate,
    previousVersion,
    nextVersion,
    diffSummary: diff.summary,
  };

  await writeJson(resolve(runRoot(runId), 'approval.json'), approvalSummary);
  await updateRunRecord(runId, (run) => ({
    ...run,
    status: 'approved',
    completedAt: new Date().toISOString(),
  }));

  return approvalSummary;
}
