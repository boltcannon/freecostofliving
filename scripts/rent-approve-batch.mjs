import { approveBatch, loadBatch, parseArgs, saveBatch } from './rent-lib.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.batch) {
  throw new Error('Usage: npm run rent:approve-batch -- --batch <batchId>');
}

const batch = await loadBatch(args.batch);
batch.batch.approvalStatus = 'approved';
const result = await approveBatch(batch);
await saveBatch(batch);

console.log(
  JSON.stringify(
    {
      batchId: batch.batch.id,
      approvedBatchIds: result.approvedSnapshot.approvedBatchIds,
      segmentCount: result.report.segmentSummaries.length,
      cityModelCount: result.report.cityModels.length,
    },
    null,
    2,
  ),
);
