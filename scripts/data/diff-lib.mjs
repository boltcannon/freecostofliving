import { resolve } from 'node:path';
import { loadApprovedDataset } from './dataset.mjs';
import { readJson, writeJson } from './json.mjs';
import { runRoot } from './paths.mjs';

function summarizeObservationDiff(approvedDataset, observation) {
  const previous = approvedDataset.observations.find(
    (entry) =>
      entry.supersededAt == null &&
      entry.cityId === observation.cityId &&
      (entry.neighbourhoodId ?? null) === (observation.neighbourhoodId ?? null) &&
      entry.itemId === observation.itemId &&
      entry.sourceId === observation.sourceId,
  );

  if (!previous) {
    return {
      kind: 'new',
      observationId: observation.id,
      itemId: observation.itemId,
      cityId: observation.cityId,
      previousMedianValue: null,
      nextMedianValue: observation.medianValue,
    };
  }

  return {
    kind: previous.medianValue === observation.medianValue ? 'unchanged' : 'changed',
    observationId: observation.id,
    itemId: observation.itemId,
    cityId: observation.cityId,
    previousMedianValue: previous.medianValue,
    nextMedianValue: observation.medianValue,
  };
}

export async function diffRun(runId) {
  const [approvedDataset, staged] = await Promise.all([
    loadApprovedDataset(),
    readJson(resolve(runRoot(runId), 'normalized.json')),
  ]);

  const observationDiffs = staged.observations.map((observation) => summarizeObservationDiff(approvedDataset, observation));
  const exchangeRateDiffs = staged.exchangeRates.map((snapshot) => {
    const previous = approvedDataset.exchangeRates.find((entry) => entry.sourceId === snapshot.sourceId && entry.rateDate === snapshot.rateDate);
    return {
      kind: previous ? 'changed' : 'new',
      snapshotId: snapshot.id,
      rateDate: snapshot.rateDate,
      sourceId: snapshot.sourceId,
    };
  });

  const diff = {
    runId,
    generatedAt: new Date().toISOString(),
    observations: observationDiffs,
    exchangeRates: exchangeRateDiffs,
    anomalies: staged.anomalies,
    summary: {
      newObservations: observationDiffs.filter((entry) => entry.kind === 'new').length,
      changedObservations: observationDiffs.filter((entry) => entry.kind === 'changed').length,
      unchangedObservations: observationDiffs.filter((entry) => entry.kind === 'unchanged').length,
      newExchangeRateSnapshots: exchangeRateDiffs.filter((entry) => entry.kind === 'new').length,
    },
  };

  await writeJson(resolve(runRoot(runId), 'diff.json'), diff);
  return diff;
}
