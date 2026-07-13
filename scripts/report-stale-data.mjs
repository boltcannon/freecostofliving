import dataset from '../data/approved/current.dataset.json' with { type: 'json' };
import { cityPublications } from './site-publication.mjs';

function daysOld(dateValue) {
  return Math.max(0, Math.round((new Date(dataset.generatedAt).getTime() - new Date(dateValue).getTime()) / 86400000));
}

const nearStaleThreshold = Math.max(0, dataset.publicationThresholds.maximumCoreAgeDaysForPreview - 30);
const staleObservations = dataset.observations
  .filter((observation) => observation.supersededAt == null)
  .map((observation) => ({
    id: observation.id,
    cityId: observation.cityId,
    itemId: observation.itemId,
    lastVerifiedAt: observation.lastVerifiedAt,
    ageDays: daysOld(observation.lastVerifiedAt),
  }))
  .filter((observation) => observation.ageDays >= nearStaleThreshold)
  .sort((left, right) => right.ageDays - left.ageDays);

const output = {
  generatedAt: new Date().toISOString(),
  nearStaleThreshold,
  previewRiskCities: cityPublications.filter((entry) => ['stale', 'limited-preview', 'authoritative-review-required'].includes(entry.state)),
  staleObservations,
};

console.log(JSON.stringify(output, null, 2));
