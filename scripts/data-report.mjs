import { parseArgs, requireFlag } from './data/cli.mjs';
import { reportRun } from './data/report-lib.mjs';

const flags = parseArgs(process.argv.slice(2));
const runId = requireFlag(flags, 'run');
const result = await reportRun(runId);

console.log(JSON.stringify(result, null, 2));
