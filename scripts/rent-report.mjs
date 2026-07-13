import { loadBatch, parseArgs, writeBatchReport } from './rent-lib.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.batch) {
  throw new Error('Usage: npm run rent:report -- --batch <batchId>');
}

const batch = await loadBatch(args.batch);
const report = await writeBatchReport(batch);
console.log(JSON.stringify(report, null, 2));
