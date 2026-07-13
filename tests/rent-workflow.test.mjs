import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createBatchTemplate,
  detectDuplicateFlags,
  detectOutlierFlags,
  summarizeRentBatch,
} from '../scripts/rent-lib.mjs';

function buildObservation(overrides = {}) {
  return {
    id: 'obs-1',
    batchId: 'batch-1',
    cityId: 'bengaluru',
    neighbourhoodId: 'bengaluru-whitefield',
    propertyType: 'apartment',
    bedroomCount: '1',
    occupancyType: 'private',
    furnishingStatus: 'unfurnished',
    monthlyRent: 21000,
    maintenanceCharge: 2500,
    depositAmount: 100000,
    minimumValue: 20000,
    medianValue: 21000,
    maximumValue: 22000,
    observationDate: '2026-07-10',
    collectionDate: '2026-07-11',
    sourceClass: 'editorial_estimate',
    evidenceType: 'manual_listing_review',
    evidenceReferenceId: 'evidence-1',
    geographicPrecision: 'neighbourhood',
    contributorId: 'collector-a',
    reviewer: 'reviewer-a',
    reviewStatus: 'approved',
    outlierStatus: 'none',
    confidenceScore: 0.72,
    duplicateOfObservationId: null,
    includesMaintenanceInRent: false,
    includesDepositInRent: false,
    privateAddressRedacted: true,
    notes: 'Manual review.',
    ...overrides,
  };
}

function buildBatchDocument() {
  const batch = createBatchTemplate({ batchId: 'batch-1', collector: 'collector-a', reviewer: 'reviewer-a' });
  batch.evidenceReferences = [
    {
      id: 'evidence-1',
      cityId: 'bengaluru',
      label: 'Manual quote 1',
      sourceClass: 'editorial_estimate',
      evidenceType: 'manual_listing_review',
      sourceName: 'Manual review',
      sourceUrl: null,
      observedAt: '2026-07-10',
      collectedAt: '2026-07-11',
      legalBasis: 'Manual note retained with minimal facts.',
      permissionNotes: 'No copyrighted description stored.',
      notes: 'Collector note.',
    },
    {
      id: 'evidence-2',
      cityId: 'bengaluru',
      label: 'Manual quote 2',
      sourceClass: 'user_submitted',
      evidenceType: 'tenant_quote',
      sourceName: 'Tenant quote',
      sourceUrl: null,
      observedAt: '2026-07-09',
      collectedAt: '2026-07-11',
      legalBasis: 'Direct quote recorded without PII.',
      permissionNotes: 'Contributor approved retention of summary numbers only.',
      notes: 'Collector note.',
    },
  ];
  batch.batch.rawEvidenceReferenceIds = batch.evidenceReferences.map((entry) => entry.id);
  return batch;
}

test('duplicate detection flags repeated evidence for the same rent segment', () => {
  const duplicates = detectDuplicateFlags([
    buildObservation(),
    buildObservation({ id: 'obs-2' }),
  ]);

  assert.equal(duplicates.length, 1);
  assert.equal(duplicates[0].observationId, 'obs-2');
});

test('outlier detection flags a rent that breaks the segment IQR bounds', () => {
  const outliers = detectOutlierFlags([
    buildObservation({ id: 'obs-1', medianValue: 21000 }),
    buildObservation({ id: 'obs-2', evidenceReferenceId: 'evidence-2', contributorId: 'collector-b', medianValue: 21500 }),
    buildObservation({ id: 'obs-3', evidenceReferenceId: 'evidence-3', contributorId: 'collector-c', medianValue: 46000 }),
  ]);

  assert.equal(outliers.length, 1);
  assert.equal(outliers[0].observationId, 'obs-3');
});

test('segment summary requires multiple observations and independent evidence references', () => {
  const batch = buildBatchDocument();
  batch.observations = [
    buildObservation({ id: 'obs-1', evidenceReferenceId: 'evidence-1', contributorId: 'collector-a', medianValue: 21000 }),
    buildObservation({ id: 'obs-2', evidenceReferenceId: 'evidence-2', contributorId: 'collector-b', medianValue: 22000 }),
    buildObservation({ id: 'obs-3', evidenceReferenceId: 'evidence-2', contributorId: 'collector-c', medianValue: 21800 }),
  ];
  batch.batch.observationIds = batch.observations.map((entry) => entry.id);

  const report = summarizeRentBatch(batch);

  assert.equal(report.segmentSummaries.length, 1);
  assert.equal(report.segmentSummaries[0].publishable, true);
  assert.equal(report.segmentSummaries[0].independentEvidenceCount, 2);
  assert.equal(report.segmentSummaries[0].observationCount, 3);
});

test('deposit inclusion keeps a segment out of publishable status', () => {
  const batch = buildBatchDocument();
  batch.observations = [
    buildObservation({ id: 'obs-1', evidenceReferenceId: 'evidence-1' }),
    buildObservation({ id: 'obs-2', evidenceReferenceId: 'evidence-2', contributorId: 'collector-b' }),
    buildObservation({
      id: 'obs-3',
      evidenceReferenceId: 'evidence-3',
      contributorId: 'collector-c',
      includesDepositInRent: true,
    }),
  ];
  batch.evidenceReferences.push({
    ...batch.evidenceReferences[1],
    id: 'evidence-3',
    label: 'Manual quote 3',
  });
  batch.batch.rawEvidenceReferenceIds = batch.evidenceReferences.map((entry) => entry.id);
  batch.batch.observationIds = batch.observations.map((entry) => entry.id);

  const report = summarizeRentBatch(batch);

  assert.equal(report.segmentSummaries[0].publishable, false);
});

test('city model uses balanced editorial weighting across publishable neighbourhood segments', () => {
  const batch = buildBatchDocument();
  batch.evidenceReferences.push({
    ...batch.evidenceReferences[1],
    id: 'evidence-3',
    label: 'Manual quote 3',
  });
  batch.evidenceReferences.push({
    ...batch.evidenceReferences[1],
    id: 'evidence-4',
    label: 'Manual quote 4',
  });
  batch.observations = [
    buildObservation({ id: 'wf-1', evidenceReferenceId: 'evidence-1', contributorId: 'collector-a', medianValue: 21000 }),
    buildObservation({ id: 'wf-2', evidenceReferenceId: 'evidence-2', contributorId: 'collector-b', medianValue: 22000 }),
    buildObservation({ id: 'wf-3', evidenceReferenceId: 'evidence-3', contributorId: 'collector-c', medianValue: 21800 }),
    buildObservation({ id: 'hsr-1', neighbourhoodId: 'bengaluru-hsr-layout', evidenceReferenceId: 'evidence-1', medianValue: 23000 }),
    buildObservation({ id: 'hsr-2', neighbourhoodId: 'bengaluru-hsr-layout', evidenceReferenceId: 'evidence-2', contributorId: 'collector-b', medianValue: 23200 }),
    buildObservation({ id: 'hsr-3', neighbourhoodId: 'bengaluru-hsr-layout', evidenceReferenceId: 'evidence-4', contributorId: 'collector-d', medianValue: 22800 }),
  ];
  batch.batch.observationIds = batch.observations.map((entry) => entry.id);
  batch.batch.rawEvidenceReferenceIds = batch.evidenceReferences.map((entry) => entry.id);

  const report = summarizeRentBatch(batch);

  assert.equal(report.cityModels.length, 1);
  assert.equal(report.cityModels[0].weightingStrategy, 'editorial_balance');
  assert.equal(report.cityModels[0].weights.length, 2);
  assert.ok(report.cityModels[0].medianValue > 22000);
});
