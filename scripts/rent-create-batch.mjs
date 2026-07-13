import { createBatchTemplate, parseArgs, saveBatch } from './rent-lib.mjs';

const args = parseArgs(process.argv.slice(2));
const batch = createBatchTemplate({
  batchId: args.id,
  cityId: args.city ?? 'bengaluru',
  collector: args.collector ?? 'codex',
  reviewer: args.reviewer ?? null,
  scope: args.scope,
  methodology: args.methodology,
});

await saveBatch(batch);
console.log(JSON.stringify({ created: batch.batch.id }, null, 2));
