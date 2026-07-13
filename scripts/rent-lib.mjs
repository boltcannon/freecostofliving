import path from 'node:path';
import { mkdir, access } from 'node:fs/promises';
import { readJson, writeJson } from './data/json.mjs';

const TODAY = '2026-07-13';
const RENT_FRESHNESS_DAYS = 180;
const MIN_OBSERVATIONS = 3;
const MIN_INDEPENDENT_EVIDENCE = 2;
const STRONG_OBSERVATIONS = 5;
const STRONG_EVIDENCE = 3;

export function rentRoot() {
  return path.resolve('data', 'rent');
}

export function batchPath(batchId) {
  return path.join(rentRoot(), 'batches', `${batchId}.json`);
}

export function reportPath(batchId) {
  return path.join(rentRoot(), 'reports', `${batchId}.report.json`);
}

export function approvedSnapshotPath() {
  return path.join(rentRoot(), 'approved', 'current.rent.json');
}

export async function ensureRentWorkspace() {
  await mkdir(path.join(rentRoot(), 'batches'), { recursive: true });
  await mkdir(path.join(rentRoot(), 'reports'), { recursive: true });
  await mkdir(path.join(rentRoot(), 'approved'), { recursive: true });
}

export function parseArgs(argv) {
  const args = {};
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (!current.startsWith('--')) continue;
    const key = current.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith('--')) {
      args[key] = true;
      continue;
    }
    args[key] = next;
    index += 1;
  }
  return args;
}

export function createBatchTemplate({
  batchId,
  cityId = 'bengaluru',
  collector = 'codex',
  reviewer = null,
  scope = 'Bengaluru neighbourhood rent evidence',
  methodology = 'Manual evidence collection only. No automated scraping of proprietary portals.',
} = {}) {
  const id = batchId ?? `bengaluru-rent-${TODAY}`;
  return {
    version: '1.0.0',
    batch: {
      id,
      cityId,
      collector,
      reviewer,
      collectionWindowStart: TODAY,
      collectionWindowEnd: TODAY,
      collectionMethodology: methodology,
      geographicScope: scope,
      includedHousingTypes: [
        'one-bedroom unfurnished private rental',
        'one-bedroom furnished private rental',
        'two-bedroom unfurnished private rental',
        'two-bedroom furnished private rental',
      ],
      exclusionRules: [
        'Exclude observations that bundle deposits into monthly rent.',
        'Exclude observations without bedroom or furnishing context.',
        'Exclude observations outside Bengaluru municipal scope.',
      ],
      rawEvidenceReferenceIds: [],
      observationIds: [],
      duplicateCount: 0,
      outlierCount: 0,
      approvalStatus: 'draft',
      notes: 'Template batch. Add manually collected evidence before review.',
    },
    evidenceReferences: [],
    observations: [],
    reviewLog: [],
  };
}

export async function loadBatch(batchId) {
  return readJson(batchPath(batchId));
}

export async function saveBatch(batchDocument) {
  await ensureRentWorkspace();
  await writeJson(batchPath(batchDocument.batch.id), batchDocument);
  return batchDocument;
}

function segmentKey(observation) {
  return [
    observation.neighbourhoodId,
    observation.propertyType,
    observation.bedroomCount,
    observation.occupancyType,
    observation.furnishingStatus,
  ].join('::');
}

function cityModelKey(observation) {
  return [observation.bedroomCount, observation.occupancyType, observation.furnishingStatus].join('::');
}

function median(values) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1] + sorted[middle]) / 2 : sorted[middle];
}

function quartile(values, percentile) {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  const position = (sorted.length - 1) * percentile;
  const lower = Math.floor(position);
  const upper = Math.ceil(position);
  if (lower === upper) return sorted[lower];
  return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
}

function daysSince(dateValue, referenceDate = TODAY) {
  return Math.max(0, Math.round((Date.parse(referenceDate) - Date.parse(dateValue)) / 86400000));
}

function varianceScore(values) {
  if (values.length <= 1) return 0;
  const midpoint = median(values);
  if (midpoint <= 0) return 1;
  const spread = Math.max(...values) - Math.min(...values);
  return Number((spread / midpoint).toFixed(3));
}

export function detectDuplicateFlags(observations) {
  const seen = new Map();
  const duplicates = [];

  for (const observation of observations) {
    const key = [
      observation.neighbourhoodId,
      observation.propertyType,
      observation.bedroomCount,
      observation.occupancyType,
      observation.furnishingStatus,
      observation.evidenceReferenceId,
      observation.medianValue,
      observation.observationDate,
    ].join('::');
    if (seen.has(key)) {
      duplicates.push({
        observationId: observation.id,
        duplicateOfObservationId: seen.get(key),
        reason: 'Identical segment, evidence reference, rent value, and observation date.',
      });
    } else {
      seen.set(key, observation.id);
    }
  }

  return duplicates;
}

export function detectOutlierFlags(observations) {
  const bySegment = new Map();
  for (const observation of observations) {
    const key = segmentKey(observation);
    const current = bySegment.get(key) ?? [];
    current.push(observation);
    bySegment.set(key, current);
  }

  const flags = [];

  for (const segmentObservations of bySegment.values()) {
    const values = segmentObservations.map((entry) => entry.medianValue);
    if (values.length < 3) continue;

    const q1 = quartile(values, 0.25);
    const q3 = quartile(values, 0.75);
    const iqr = q3 - q1;
    const lowerBound = Math.max(0, q1 - iqr * 1.5);
    const upperBound = q3 + iqr * 1.5;
    const midpoint = median(values);

    for (const observation of segmentObservations) {
      const exceedsIqrBounds = observation.medianValue < lowerBound || observation.medianValue > upperBound;
      const exceedsSmallSampleRatio =
        values.length <= 4 && (observation.medianValue < midpoint * 0.5 || observation.medianValue > midpoint * 1.6);
      if (exceedsIqrBounds || exceedsSmallSampleRatio) {
        flags.push({
          observationId: observation.id,
          reason: `Median value ${observation.medianValue} falls outside the segment IQR bounds ${lowerBound.toFixed(0)}-${upperBound.toFixed(0)}.`,
        });
      }
    }
  }

  return flags;
}

export function summarizeRentBatch(batchDocument, options = {}) {
  const referenceDate = options.referenceDate ?? TODAY;
  const observations = batchDocument.observations ?? [];
  const evidenceReferences = batchDocument.evidenceReferences ?? [];
  const duplicateFlags = detectDuplicateFlags(observations);
  const outlierFlags = detectOutlierFlags(observations);
  const evidenceMap = new Map(evidenceReferences.map((entry) => [entry.id, entry]));
  const groups = new Map();

  for (const observation of observations) {
    const key = segmentKey(observation);
    const current = groups.get(key) ?? [];
    current.push(observation);
    groups.set(key, current);
  }

  const segmentSummaries = [...groups.entries()].map(([key, entries]) => {
    const values = entries.map((entry) => entry.medianValue);
    const independentEvidenceIds = new Set(entries.map((entry) => entry.evidenceReferenceId));
    const contributors = new Set(entries.map((entry) => entry.contributorId));
    const sourceClassMix = [...new Set(entries.map((entry) => entry.sourceClass))];
    const recencyDays = Math.min(...entries.map((entry) => daysSince(entry.observationDate, referenceDate)));
    const unresolvedDuplicates = duplicateFlags.filter((flag) => entries.some((entry) => entry.id === flag.observationId));
    const unresolvedOutliers = outlierFlags.filter((flag) => entries.some((entry) => entry.id === flag.observationId));
    const invalidDefinitionEntries = entries.filter(
      (entry) =>
        entry.includesDepositInRent ||
        entry.furnishingStatus === 'unknown' ||
        (entry.occupancyType === 'private' && entry.bedroomCount === 'shared_room') ||
        (entry.occupancyType === 'shared' && entry.bedroomCount !== 'shared_room' && entry.propertyType === 'room'),
    );
    const consistencyPenalty = varianceScore(values);
    const coverageBonus = Math.min(1, entries.length / STRONG_OBSERVATIONS);
    const evidenceBonus = Math.min(1, independentEvidenceIds.size / STRONG_EVIDENCE);
    const recencyBonus = Math.max(0, 1 - recencyDays / RENT_FRESHNESS_DAYS);
    const averageObservationConfidence =
      entries.reduce((sum, entry) => sum + entry.confidenceScore, 0) / Math.max(entries.length, 1);
    const publishable =
      entries.length >= MIN_OBSERVATIONS &&
      independentEvidenceIds.size >= MIN_INDEPENDENT_EVIDENCE &&
      recencyDays <= RENT_FRESHNESS_DAYS &&
      unresolvedDuplicates.length === 0 &&
      unresolvedOutliers.length === 0 &&
      invalidDefinitionEntries.length === 0 &&
      entries.every((entry) => entry.reviewStatus === 'approved' || entry.reviewStatus === 'reviewed');
    const confidenceScore = Number(
      Math.max(
        0,
        Math.min(
          1,
          averageObservationConfidence * 0.4 +
            coverageBonus * 0.2 +
            evidenceBonus * 0.15 +
            recencyBonus * 0.15 +
            (publishable ? 0.15 : 0.02) -
            consistencyPenalty * 0.12,
        ),
      ).toFixed(3),
    );

    const [neighbourhoodId, propertyType, bedroomCount, occupancyType, furnishingStatus] = key.split('::');
    return {
      id: `${batchDocument.batch.cityId}-${neighbourhoodId}-${propertyType}-${bedroomCount}-${occupancyType}-${furnishingStatus}`,
      cityId: batchDocument.batch.cityId,
      neighbourhoodId,
      propertyType,
      bedroomCount,
      occupancyType,
      furnishingStatus,
      publishable,
      observationIds: entries.map((entry) => entry.id),
      independentEvidenceCount: independentEvidenceIds.size,
      contributorCount: contributors.size,
      sourceClassMix,
      observationCount: entries.length,
      minimumValue: Math.min(...values),
      medianValue: median(values),
      maximumValue: Math.max(...values),
      interquartileRange: Number((quartile(values, 0.75) - quartile(values, 0.25)).toFixed(2)),
      recencyDays,
      varianceScore: consistencyPenalty,
      confidenceScore,
      reviewStatus: publishable ? 'reviewed' : 'review-required',
      notes: publishable
        ? 'Segment clears the minimum evidence rules.'
        : 'Segment still needs more evidence, fresher data, duplicate/outlier resolution, or cleaner housing-definition handling before publication.',
      evidenceReferences: [...independentEvidenceIds].map((referenceId) => evidenceMap.get(referenceId)?.label ?? referenceId),
    };
  });

  const cityGroups = new Map();
  for (const summary of segmentSummaries.filter((entry) => entry.publishable)) {
    const key = cityModelKey(summary);
    const current = cityGroups.get(key) ?? [];
    current.push(summary);
    cityGroups.set(key, current);
  }

  const cityModels = [...cityGroups.entries()].map(([key, summaries]) => {
    const [bedroomCount, occupancyType, furnishingStatus] = key.split('::');
    const weights = summaries.map((summary) => ({
      neighbourhoodId: summary.neighbourhoodId,
      weight: 1,
      rationale: 'Balanced editorial weighting because defensible population or supply weights are not yet committed.',
    }));
    const weightedMedian =
      summaries.reduce((sum, summary, index) => sum + summary.medianValue * weights[index].weight, 0) /
      weights.reduce((sum, entry) => sum + entry.weight, 0);
    const confidenceScore =
      summaries.reduce((sum, summary) => sum + summary.confidenceScore, 0) / Math.max(summaries.length, 1);

    return {
      id: `${batchDocument.batch.cityId}-${bedroomCount}-${occupancyType}-${furnishingStatus}`,
      cityId: batchDocument.batch.cityId,
      bedroomCount,
      occupancyType,
      furnishingStatus,
      weightingStrategy: 'editorial_balance',
      reproducible: true,
      observationIds: summaries.flatMap((summary) => summary.observationIds),
      segmentIds: summaries.map((summary) => summary.id),
      weights,
      minimumValue: Math.min(...summaries.map((summary) => summary.minimumValue)),
      medianValue: Number(weightedMedian.toFixed(2)),
      maximumValue: Math.max(...summaries.map((summary) => summary.maximumValue)),
      confidenceScore: Number(confidenceScore.toFixed(3)),
      reviewStatus: summaries.every((summary) => summary.publishable) ? 'reviewed' : 'review-required',
      notes: 'Balanced editorial city model from reviewed neighbourhood segment medians.',
    };
  });

  return {
    batchId: batchDocument.batch.id,
    cityId: batchDocument.batch.cityId,
    generatedAt: TODAY,
    duplicateFlags,
    outlierFlags,
    segmentSummaries,
    cityModels,
    approvalReady:
      duplicateFlags.length === 0 &&
      outlierFlags.length === 0 &&
      segmentSummaries.some((entry) => entry.publishable) &&
      batchDocument.batch.approvalStatus !== 'rejected',
  };
}

export async function writeBatchReport(batchDocument) {
  const report = summarizeRentBatch(batchDocument);
  await ensureRentWorkspace();
  await writeJson(reportPath(batchDocument.batch.id), report);
  return report;
}

export async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function loadApprovedRentSnapshot() {
  const filePath = approvedSnapshotPath();
  if (!(await fileExists(filePath))) {
    return {
      generatedAt: TODAY,
      approvedBatchIds: [],
      evidenceReferences: [],
      observations: [],
      segmentSummaries: [],
      cityModels: [],
    };
  }
  return readJson(filePath);
}

export async function approveBatch(batchDocument) {
  const report = await writeBatchReport(batchDocument);
  if (!report.approvalReady) {
    throw new Error(`Batch ${batchDocument.batch.id} is not approval-ready.`);
  }

  const approvedSnapshot = await loadApprovedRentSnapshot();
  const nextSnapshot = {
    generatedAt: TODAY,
    approvedBatchIds: [...new Set([...approvedSnapshot.approvedBatchIds, batchDocument.batch.id])],
    evidenceReferences: [
      ...approvedSnapshot.evidenceReferences.filter(
        (entry) => !batchDocument.evidenceReferences.some((incoming) => incoming.id === entry.id),
      ),
      ...batchDocument.evidenceReferences,
    ],
    observations: [
      ...approvedSnapshot.observations.filter(
        (entry) => !batchDocument.observations.some((incoming) => incoming.id === entry.id),
      ),
      ...batchDocument.observations,
    ],
    segmentSummaries: [
      ...approvedSnapshot.segmentSummaries.filter(
        (entry) => !report.segmentSummaries.some((incoming) => incoming.id === entry.id),
      ),
      ...report.segmentSummaries,
    ],
    cityModels: [
      ...approvedSnapshot.cityModels.filter((entry) => !report.cityModels.some((incoming) => incoming.id === entry.id)),
      ...report.cityModels,
    ],
  };

  await writeJson(approvedSnapshotPath(), nextSnapshot);
  return { report, approvedSnapshot: nextSnapshot };
}
