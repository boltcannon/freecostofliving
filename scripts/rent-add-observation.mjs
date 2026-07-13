import { readJson } from './data/json.mjs';
import { loadBatch, parseArgs, saveBatch } from './rent-lib.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.batch || !args.input) {
  throw new Error('Usage: npm run rent:add-observation -- --batch <batchId> --input <jsonFile>');
}

const batch = await loadBatch(args.batch);
const input = await readJson(args.input);
const observations = Array.isArray(input) ? input : [input];

for (const observation of observations) {
  if (batch.observations.some((entry) => entry.id === observation.id)) {
    throw new Error(`Observation ${observation.id} already exists in batch ${args.batch}.`);
  }
  batch.observations.push(observation);
}

batch.batch.observationIds = batch.observations.map((entry) => entry.id);
batch.batch.rawEvidenceReferenceIds = [...new Set([...batch.batch.rawEvidenceReferenceIds, ...batch.evidenceReferences.map((entry) => entry.id)])];

await saveBatch(batch);
console.log(JSON.stringify({ batchId: batch.batch.id, observationCount: batch.observations.length }, null, 2));
