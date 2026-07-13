import { parseArgs, requireFlag } from './data/cli.mjs';
import { fetchSourceSnapshot } from './data/fetch-lib.mjs';

const flags = parseArgs(process.argv.slice(2));
const sourceId = requireFlag(flags, 'source');
const snapshotPath = typeof flags.snapshotPath === 'string' ? flags.snapshotPath : null;
const result = await fetchSourceSnapshot(sourceId, { snapshotPath });

console.log(JSON.stringify(result, null, 2));
