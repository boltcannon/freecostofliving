import { loadBatch, parseArgs, saveBatch, writeBatchReport } from './rent-lib.mjs';

const args = parseArgs(process.argv.slice(2));
if (!args.batch || !args.reviewer) {
  throw new Error('Usage: npm run rent:review-batch -- --batch <batchId> --reviewer <name>');
}

const batch = await loadBatch(args.batch);
const report = await writeBatchReport(batch);

batch.batch.reviewer = args.reviewer;
batch.batch.duplicateCount = report.duplicateFlags.length;
batch.batch.outlierCount = report.outlierFlags.length;
batch.batch.approvalStatus = report.approvalReady ? 'reviewed' : 'review-required';
batch.reviewLog.push({
  reviewedAt: '2026-07-13',
  reviewer: args.reviewer,
  approvalStatus: batch.batch.approvalStatus,
  notes: report.approvalReady
    ? 'Batch is ready for explicit approval.'
    : 'Batch still has unresolved evidence issues or insufficient publishable segments.',
});

await saveBatch(batch);
console.log(JSON.stringify({ batchId: batch.batch.id, approvalStatus: batch.batch.approvalStatus }, null, 2));
