import { loadApprovedDataset } from './dataset.mjs';

export async function getSourceRegistry() {
  const dataset = await loadApprovedDataset();
  return dataset.sources;
}

export async function getSourceById(sourceId) {
  const sources = await getSourceRegistry();
  const source = sources.find((entry) => entry.id === sourceId);
  if (!source) {
    throw new Error(`Unknown source "${sourceId}".`);
  }
  return source;
}
