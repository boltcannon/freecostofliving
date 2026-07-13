import { resolve } from 'node:path';
import { loadApprovedDataset } from './dataset.mjs';
import { readJson, writeJson } from './json.mjs';
import { updateRunRecord } from './runs.mjs';
import { runRoot } from './paths.mjs';

function assert(condition, message, errors) {
  if (!condition) {
    errors.push(message);
  }
}

export async function validateRun(runId) {
  const staged = await readJson(resolve(runRoot(runId), 'normalized.json'));
  const approvedDataset = await loadApprovedDataset();
  const errors = [];

  const sourceIds = new Set(approvedDataset.sources.map((source) => source.id));
  const cityIds = new Set(approvedDataset.cities.map((city) => city.id));
  const itemIds = new Set(approvedDataset.items.map((item) => item.id));

  for (const observation of staged.observations) {
    assert(sourceIds.has(observation.sourceId), `Unknown source ${observation.sourceId}`, errors);
    assert(cityIds.has(observation.cityId), `Unknown city ${observation.cityId}`, errors);
    assert(itemIds.has(observation.itemId), `Unknown item ${observation.itemId}`, errors);
    assert(observation.medianValue == null || observation.medianValue >= 0, `${observation.id} has negative medianValue`, errors);
    assert(observation.minValue == null || observation.minValue >= 0, `${observation.id} has negative minValue`, errors);
    assert(observation.maxValue == null || observation.maxValue >= 0, `${observation.id} has negative maxValue`, errors);
    assert(observation.confidenceScore >= 0 && observation.confidenceScore <= 1, `${observation.id} has invalid confidenceScore`, errors);
    if (observation.minValue != null && observation.maxValue != null) {
      assert(observation.minValue <= observation.maxValue, `${observation.id} has minValue greater than maxValue`, errors);
    }
    if (observation.medianValue != null && observation.minValue != null) {
      assert(observation.medianValue >= observation.minValue, `${observation.id} has medianValue below minValue`, errors);
    }
    if (observation.medianValue != null && observation.maxValue != null) {
      assert(observation.medianValue <= observation.maxValue, `${observation.id} has medianValue above maxValue`, errors);
    }
  }

  for (const snapshot of staged.exchangeRates) {
    assert(Object.keys(snapshot.rates).length > 0, `${snapshot.id} has no exchange rates`, errors);
  }

  const result = {
    runId,
    validatedAt: new Date().toISOString(),
    valid: errors.length === 0,
    errors,
  };

  await writeJson(resolve(runRoot(runId), 'validation.json'), result);
  await updateRunRecord(runId, (run) => ({
    ...run,
    status: errors.length === 0 ? 'validated' : 'failed',
    validationErrors: errors,
    errorSummary: errors[0] ?? null,
  }));

  if (errors.length > 0) {
    throw new Error(`Validation failed for run ${runId}: ${errors[0]}`);
  }

  return result;
}
