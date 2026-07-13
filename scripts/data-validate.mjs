import { parseArgs, requireFlag } from './data/cli.mjs';
import { validateRun } from './data/validate-lib.mjs';

const flags = parseArgs(process.argv.slice(2));
const runId = requireFlag(flags, 'run');
const result = await validateRun(runId);

console.log(JSON.stringify(result, null, 2));
