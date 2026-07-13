import { parseArgs, requireFlag } from './data/cli.mjs';
import { approveRun } from './data/approve-lib.mjs';

const flags = parseArgs(process.argv.slice(2));
const runId = requireFlag(flags, 'run');
const approvedBy = typeof flags.approvedBy === 'string' ? flags.approvedBy : 'codex';
const result = await approveRun(runId, approvedBy);

console.log(JSON.stringify(result, null, 2));
