import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { writeJson } from './json.mjs';
import { rawRoot, rejectedRoot, runRoot } from './paths.mjs';

function todayStamp() {
  return '2026-07-13';
}

export function createRunId(sourceId) {
  const compactTime = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-');
  return `${compactTime}-${sourceId}`;
}

export function getRawSnapshotDir(sourceId, dateStamp = todayStamp()) {
  return resolve(rawRoot(), sourceId, dateStamp);
}

export async function initializeRunRecord({ runId, sourceId, transformationVersion, contentHash, rawDirectory }) {
  const root = runRoot(runId);
  await mkdir(root, { recursive: true });

  const runRecord = {
    runId,
    sourceId,
    startedAt: new Date().toISOString(),
    completedAt: null,
    status: 'fetched',
    recordsFetched: 0,
    recordsAccepted: 0,
    recordsRejected: 0,
    validationErrors: [],
    transformationVersion,
    contentHash,
    rawDirectory,
    errorSummary: null,
  };

  await writeJson(resolve(root, 'run.json'), runRecord);
  return runRecord;
}

export async function updateRunRecord(runId, updater) {
  const root = runRoot(runId);
  const filePath = resolve(root, 'run.json');
  const current = JSON.parse(await (await import('node:fs/promises')).readFile(filePath, 'utf8'));
  const next = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
  await writeJson(filePath, next);
  return next;
}

export function getRejectedFilePath(runId) {
  return resolve(rejectedRoot(), `${runId}.rejections.json`);
}
