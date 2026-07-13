import { resolve } from 'node:path';

export function repoRoot() {
  return resolve(process.env.FCOL_DATA_WORKSPACE ?? process.cwd());
}

export function dataRoot() {
  return resolve(repoRoot(), 'data');
}

export function rawRoot() {
  return resolve(dataRoot(), 'raw');
}

export function stagedRoot() {
  return resolve(dataRoot(), 'staged');
}

export function approvedRoot() {
  return resolve(dataRoot(), 'approved');
}

export function approvedHistoryRoot() {
  return resolve(approvedRoot(), 'history');
}

export function rejectedRoot() {
  return resolve(dataRoot(), 'rejected');
}

export function runRoot(runId) {
  return resolve(stagedRoot(), 'runs', runId);
}
