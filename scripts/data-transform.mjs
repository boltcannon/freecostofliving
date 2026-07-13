import { parseArgs, requireFlag } from './data/cli.mjs';
import { transformRun } from './data/transform-lib.mjs';

const flags = parseArgs(process.argv.slice(2));
const runId = requireFlag(flags, 'run');
const result = await transformRun(runId);

console.log(JSON.stringify({
  runId: result.runId,
  sourceId: result.sourceId,
  observations: result.observations.length,
  exchangeRates: result.exchangeRates.length,
  anomalies: result.anomalies.length,
}, null, 2));
