import { parseArgs, requireFlag } from './data/cli.mjs';
import { diffRun } from './data/diff-lib.mjs';

const flags = parseArgs(process.argv.slice(2));
const runId = requireFlag(flags, 'run');
const result = await diffRun(runId);

console.log(JSON.stringify(result.summary, null, 2));
