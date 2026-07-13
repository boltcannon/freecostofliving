import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { approvedHistoryRoot, approvedRoot } from './paths.mjs';
import { readJson, writeJson } from './json.mjs';

export function approvedDatasetPath() {
  return resolve(approvedRoot(), 'current.dataset.json');
}

export async function loadApprovedDataset() {
  return readJson(approvedDatasetPath());
}

export async function backupApprovedDataset(datasetVersion) {
  const backupPath = resolve(approvedHistoryRoot(), `${datasetVersion}.dataset.json`);
  await mkdir(approvedHistoryRoot(), { recursive: true });
  await copyFile(approvedDatasetPath(), backupPath);
  return backupPath;
}

export async function saveApprovedDataset(dataset) {
  await writeJson(approvedDatasetPath(), dataset);
}

export async function ensureApprovedDatasetExists() {
  await readFile(approvedDatasetPath(), 'utf8');
}
