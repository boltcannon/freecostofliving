import {
  currencyCodes,
  expenseCategoryIds,
  expenseItemIds,
  furnishingStatuses,
  geographyCoverageTypes,
  occupancyTypes,
  rentBedroomCounts,
  rentEvidenceTypes,
  rentGeographicPrecisions,
  rentOutlierStatuses,
  rentPropertyTypes,
  rentReviewStatuses,
  rentWeightingStrategies,
  sourceTypes,
  sourceVerificationStatuses,
  updateFrequencies,
  verificationStatuses,
  type CostOfLivingDataset,
  type ExchangeRateSnapshot,
  type PriceObservation,
} from './schema';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Data validation failed: ${message}`);
  }
}

function validateRentEvidence(dataset: CostOfLivingDataset) {
  const evidenceIds = new Set<string>();
  const batchIds = new Set<string>();
  const observationIds = new Set<string>();
  const segmentIds = new Set<string>();
  const cityModelIds = new Set<string>();

  for (const reference of dataset.rentEvidenceReferences) {
    assert(!evidenceIds.has(reference.id), `Duplicate rent evidence reference "${reference.id}".`);
    evidenceIds.add(reference.id);
    assert(dataset.cities.some((city) => city.id === reference.cityId), `Rent evidence reference ${reference.id} references unknown city "${reference.cityId}".`);
    assert(sourceTypes.includes(reference.sourceClass), `Rent evidence reference ${reference.id} has unsupported sourceClass "${reference.sourceClass}".`);
    assert(rentEvidenceTypes.includes(reference.evidenceType), `Rent evidence reference ${reference.id} has unsupported evidenceType "${reference.evidenceType}".`);
    assert(!isFutureDate(reference.observedAt), `Rent evidence reference ${reference.id} observedAt cannot be in the future.`);
    assert(!isFutureDate(reference.collectedAt), `Rent evidence reference ${reference.id} collectedAt cannot be in the future.`);
    assert(hasText(reference.legalBasis), `Rent evidence reference ${reference.id} must include legalBasis.`);
  }

  for (const batch of dataset.rentEvidenceBatches) {
    assert(!batchIds.has(batch.id), `Duplicate rent evidence batch "${batch.id}".`);
    batchIds.add(batch.id);
    assert(dataset.cities.some((city) => city.id === batch.cityId), `Rent evidence batch ${batch.id} references unknown city "${batch.cityId}".`);
    assert(rentReviewStatuses.includes(batch.approvalStatus), `Rent evidence batch ${batch.id} has unsupported approvalStatus "${batch.approvalStatus}".`);
    assert(!isFutureDate(batch.collectionWindowStart), `Rent evidence batch ${batch.id} collectionWindowStart cannot be in the future.`);
    assert(!isFutureDate(batch.collectionWindowEnd), `Rent evidence batch ${batch.id} collectionWindowEnd cannot be in the future.`);
    assert(batch.rawEvidenceReferenceIds.length >= 1, `Rent evidence batch ${batch.id} must reference at least one evidence item.`);
    for (const referenceId of batch.rawEvidenceReferenceIds) {
      assert(evidenceIds.has(referenceId), `Rent evidence batch ${batch.id} references unknown rent evidence reference "${referenceId}".`);
    }
  }

  for (const observation of dataset.rentBatchObservations) {
    assert(!observationIds.has(observation.id), `Duplicate rent batch observation "${observation.id}".`);
    observationIds.add(observation.id);
    assert(batchIds.has(observation.batchId), `Rent batch observation ${observation.id} references unknown batch "${observation.batchId}".`);
    assert(dataset.cities.some((city) => city.id === observation.cityId), `Rent batch observation ${observation.id} references unknown city "${observation.cityId}".`);
    assert(dataset.neighbourhoods.some((entry) => entry.id === observation.neighbourhoodId), `Rent batch observation ${observation.id} references unknown neighbourhood "${observation.neighbourhoodId}".`);
    assert(rentPropertyTypes.includes(observation.propertyType), `Rent batch observation ${observation.id} has unsupported propertyType "${observation.propertyType}".`);
    assert(rentBedroomCounts.includes(observation.bedroomCount), `Rent batch observation ${observation.id} has unsupported bedroomCount "${observation.bedroomCount}".`);
    assert(occupancyTypes.includes(observation.occupancyType), `Rent batch observation ${observation.id} has unsupported occupancyType "${observation.occupancyType}".`);
    assert(furnishingStatuses.includes(observation.furnishingStatus), `Rent batch observation ${observation.id} has unsupported furnishingStatus "${observation.furnishingStatus}".`);
    assert(sourceTypes.includes(observation.sourceClass), `Rent batch observation ${observation.id} has unsupported sourceClass "${observation.sourceClass}".`);
    assert(rentEvidenceTypes.includes(observation.evidenceType), `Rent batch observation ${observation.id} has unsupported evidenceType "${observation.evidenceType}".`);
    assert(rentGeographicPrecisions.includes(observation.geographicPrecision), `Rent batch observation ${observation.id} has unsupported geographicPrecision "${observation.geographicPrecision}".`);
    assert(rentReviewStatuses.includes(observation.reviewStatus), `Rent batch observation ${observation.id} has unsupported reviewStatus "${observation.reviewStatus}".`);
    assert(rentOutlierStatuses.includes(observation.outlierStatus), `Rent batch observation ${observation.id} has unsupported outlierStatus "${observation.outlierStatus}".`);
    assert(evidenceIds.has(observation.evidenceReferenceId), `Rent batch observation ${observation.id} references unknown evidenceReferenceId "${observation.evidenceReferenceId}".`);
    assert(!isFutureDate(observation.observationDate), `Rent batch observation ${observation.id} observationDate cannot be in the future.`);
    assert(!isFutureDate(observation.collectionDate), `Rent batch observation ${observation.id} collectionDate cannot be in the future.`);
    assert(observation.monthlyRent >= 0, `Rent batch observation ${observation.id} monthlyRent must be non-negative.`);
    assert(observation.medianValue >= 0, `Rent batch observation ${observation.id} medianValue must be non-negative.`);
    assert(observation.confidenceScore >= 0 && observation.confidenceScore <= 1, `Rent batch observation ${observation.id} confidenceScore must be between 0 and 1.`);
    if (observation.minimumValue != null && observation.maximumValue != null) {
      assert(observation.minimumValue <= observation.maximumValue, `Rent batch observation ${observation.id} has minimumValue greater than maximumValue.`);
    }
    if (observation.duplicateOfObservationId) {
      assert(observation.duplicateOfObservationId !== observation.id, `Rent batch observation ${observation.id} cannot duplicate itself.`);
    }
    assert(observation.includesDepositInRent === false || observation.depositAmount != null, `Rent batch observation ${observation.id} cannot flag deposit inclusion without depositAmount.`);
  }

  for (const segment of dataset.rentSegmentSummaries) {
    assert(!segmentIds.has(segment.id), `Duplicate rent segment summary "${segment.id}".`);
    segmentIds.add(segment.id);
    assert(dataset.cities.some((city) => city.id === segment.cityId), `Rent segment summary ${segment.id} references unknown city "${segment.cityId}".`);
    assert(dataset.neighbourhoods.some((entry) => entry.id === segment.neighbourhoodId), `Rent segment summary ${segment.id} references unknown neighbourhood "${segment.neighbourhoodId}".`);
    assert(rentPropertyTypes.includes(segment.propertyType), `Rent segment summary ${segment.id} has unsupported propertyType "${segment.propertyType}".`);
    assert(rentBedroomCounts.includes(segment.bedroomCount), `Rent segment summary ${segment.id} has unsupported bedroomCount "${segment.bedroomCount}".`);
    assert(occupancyTypes.includes(segment.occupancyType), `Rent segment summary ${segment.id} has unsupported occupancyType "${segment.occupancyType}".`);
    assert(furnishingStatuses.includes(segment.furnishingStatus), `Rent segment summary ${segment.id} has unsupported furnishingStatus "${segment.furnishingStatus}".`);
    assert(rentReviewStatuses.includes(segment.reviewStatus), `Rent segment summary ${segment.id} has unsupported reviewStatus "${segment.reviewStatus}".`);
    assert(segment.observationCount === segment.observationIds.length, `Rent segment summary ${segment.id} observationCount must match observationIds length.`);
    for (const observationId of segment.observationIds) {
      assert(observationIds.has(observationId), `Rent segment summary ${segment.id} references unknown observation "${observationId}".`);
    }
  }

  for (const cityModel of dataset.rentCityModels) {
    assert(!cityModelIds.has(cityModel.id), `Duplicate rent city model "${cityModel.id}".`);
    cityModelIds.add(cityModel.id);
    assert(dataset.cities.some((city) => city.id === cityModel.cityId), `Rent city model ${cityModel.id} references unknown city "${cityModel.cityId}".`);
    assert(rentBedroomCounts.includes(cityModel.bedroomCount), `Rent city model ${cityModel.id} has unsupported bedroomCount "${cityModel.bedroomCount}".`);
    assert(occupancyTypes.includes(cityModel.occupancyType), `Rent city model ${cityModel.id} has unsupported occupancyType "${cityModel.occupancyType}".`);
    assert(furnishingStatuses.includes(cityModel.furnishingStatus), `Rent city model ${cityModel.id} has unsupported furnishingStatus "${cityModel.furnishingStatus}".`);
    assert(rentWeightingStrategies.includes(cityModel.weightingStrategy), `Rent city model ${cityModel.id} has unsupported weightingStrategy "${cityModel.weightingStrategy}".`);
    assert(rentReviewStatuses.includes(cityModel.reviewStatus), `Rent city model ${cityModel.id} has unsupported reviewStatus "${cityModel.reviewStatus}".`);
    for (const segmentId of cityModel.segmentIds) {
      assert(segmentIds.has(segmentId), `Rent city model ${cityModel.id} references unknown segment "${segmentId}".`);
    }
    for (const observationId of cityModel.observationIds) {
      assert(observationIds.has(observationId), `Rent city model ${cityModel.id} references unknown observation "${observationId}".`);
    }
    const totalWeight = cityModel.weights.reduce((sum, entry) => sum + entry.weight, 0);
    assert(totalWeight > 0, `Rent city model ${cityModel.id} must include positive total weight.`);
  }
}

function hasText(value: string | null | undefined) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFutureDate(dateValue: string) {
  return new Date(dateValue).getTime() > new Date('2026-07-13').getTime();
}

function daysSince(dateValue: string) {
  return Math.round((new Date('2026-07-13').getTime() - new Date(dateValue).getTime()) / 86400000);
}

function assertKnownCurrency(currency: string, context: string) {
  assert(currencyCodes.includes(currency as (typeof currencyCodes)[number]), `${context} has unsupported currency "${currency}".`);
}

function assertObservationRange(observation: PriceObservation) {
  if (observation.minValue != null && observation.maxValue != null) {
    assert(observation.minValue <= observation.maxValue, `${observation.id} has minValue greater than maxValue.`);
  }

  if (observation.medianValue != null && observation.minValue != null) {
    assert(observation.medianValue >= observation.minValue, `${observation.id} has medianValue below minValue.`);
  }

  if (observation.medianValue != null && observation.maxValue != null) {
    assert(observation.medianValue <= observation.maxValue, `${observation.id} has medianValue above maxValue.`);
  }
}

function assertNonNegativeValue(value: number | null, context: string) {
  if (value == null) return;
  assert(Number.isFinite(value), `${context} must be finite.`);
  assert(value >= 0, `${context} cannot be negative.`);
}

function validateObservation(observation: PriceObservation, dataset: CostOfLivingDataset) {
  assert(dataset.cities.some((city) => city.id === observation.cityId), `${observation.id} references unknown city "${observation.cityId}".`);

  if (observation.neighbourhoodId) {
    assert(
      dataset.neighbourhoods.some((entry) => entry.id === observation.neighbourhoodId),
      `${observation.id} references unknown neighbourhood "${observation.neighbourhoodId}".`,
    );
  }

  assert(expenseCategoryIds.includes(observation.categoryId), `${observation.id} uses unsupported category "${observation.categoryId}".`);
  assert(expenseItemIds.includes(observation.itemId), `${observation.id} uses unsupported item "${observation.itemId}".`);
  assert(sourceTypes.includes(observation.sourceType), `${observation.id} uses unsupported source type "${observation.sourceType}".`);
  assert(verificationStatuses.includes(observation.verificationStatus), `${observation.id} uses unsupported verification status "${observation.verificationStatus}".`);
  assert(dataset.sources.some((source) => source.id === observation.sourceId), `${observation.id} references unknown source "${observation.sourceId}".`);
  assert(hasText(observation.sourceName), `${observation.id} is missing sourceName.`);
  assert(hasText(observation.sourceUrl), `${observation.id} is missing sourceUrl.`);
  assert(!isFutureDate(observation.observedAt), `${observation.id} observedAt cannot be in the future.`);
  assert(!isFutureDate(observation.lastVerifiedAt), `${observation.id} lastVerifiedAt cannot be in the future.`);
  assert(!isFutureDate(observation.recordUpdatedAt), `${observation.id} recordUpdatedAt cannot be in the future.`);
  assert(!isFutureDate(observation.effectiveAt), `${observation.id} effectiveAt cannot be in the future.`);

  if (observation.sourceRetrievedAt) {
    assert(!isFutureDate(observation.sourceRetrievedAt), `${observation.id} sourceRetrievedAt cannot be in the future.`);
  }

  if (observation.approvalDate) {
    assert(!isFutureDate(observation.approvalDate), `${observation.id} approvalDate cannot be in the future.`);
  }

  if (observation.supersededAt) {
    assert(!isFutureDate(observation.supersededAt), `${observation.id} supersededAt cannot be in the future.`);
  }

  assertKnownCurrency(observation.currency, observation.id);
  assert(observation.confidenceScore >= 0 && observation.confidenceScore <= 1, `${observation.id} confidenceScore must be between 0 and 1.`);

  if (observation.sampleSize != null) {
    assert(Number.isInteger(observation.sampleSize), `${observation.id} sampleSize must be a whole number when present.`);
    assert(observation.sampleSize >= 0, `${observation.id} sampleSize cannot be negative.`);
  }

  assertNonNegativeValue(observation.minValue, `${observation.id} minValue`);
  assertNonNegativeValue(observation.maxValue, `${observation.id} maxValue`);
  assertNonNegativeValue(observation.medianValue, `${observation.id} medianValue`);
  assertObservationRange(observation);

  if (observation.verificationStatus !== 'unavailable') {
    assert(observation.medianValue != null, `${observation.id} must include a medianValue unless marked unavailable.`);
  }

  if (observation.verificationStatus === 'verified') {
    assert(daysSince(observation.lastVerifiedAt) <= 365, `${observation.id} is stale for a verified observation.`);
  }
}

function validateExchangeRate(snapshot: ExchangeRateSnapshot, dataset: CostOfLivingDataset) {
  assert(dataset.sources.some((source) => source.id === snapshot.sourceId), `Exchange snapshot ${snapshot.id} references unknown source "${snapshot.sourceId}".`);
  assertKnownCurrency(snapshot.baseCurrency, `${snapshot.id} baseCurrency`);
  assert(hasText(snapshot.sourceName), `${snapshot.id} is missing sourceName.`);
  assert(hasText(snapshot.sourceUrl), `${snapshot.id} is missing sourceUrl.`);
  assert(!isFutureDate(snapshot.rateDate), `${snapshot.id} rateDate cannot be in the future.`);
  assert(!isFutureDate(snapshot.retrievedAt), `${snapshot.id} retrievedAt cannot be in the future.`);
  assert(!isFutureDate(snapshot.lastVerifiedAt), `${snapshot.id} lastVerifiedAt cannot be in the future.`);
  assert(verificationStatuses.includes(snapshot.verificationStatus), `${snapshot.id} has unsupported verification status "${snapshot.verificationStatus}".`);
  assert(hasText(snapshot.contentHash), `${snapshot.id} is missing contentHash.`);

  for (const [currency, value] of Object.entries(snapshot.rates)) {
    assertKnownCurrency(currency, `${snapshot.id} rate`);
    assert(typeof value === 'number' && Number.isFinite(value), `${snapshot.id} rate for ${currency} must be finite.`);
    assert(value > 0, `${snapshot.id} rate for ${currency} must be positive.`);
  }
}

export function validateCostOfLivingDataset(dataset: CostOfLivingDataset) {
  const countryIds = new Set<string>();
  const regionIds = new Set<string>();
  const cityIds = new Set<string>();
  const neighbourhoodIds = new Set<string>();
  const sourceIds = new Set<string>();
  const duplicateObservationKeys = new Set<string>();

  assert(hasText(dataset.datasetVersion), 'datasetVersion is required.');
  assert(hasText(dataset.generatedAt), 'generatedAt is required.');
  assert(hasText(dataset.methodologyUrl), 'methodologyUrl is required.');
  assert(hasText(dataset.approval.approvedAt), 'approval.approvedAt is required.');
  assert(hasText(dataset.approval.approvedBy), 'approval.approvedBy is required.');
  assert(hasText(dataset.approval.runId), 'approval.runId is required.');
  assert(!isFutureDate(dataset.generatedAt), 'generatedAt cannot be in the future.');
  assert(!isFutureDate(dataset.approval.approvedAt), 'approval.approvedAt cannot be in the future.');

  for (const country of dataset.countries) {
    assert(hasText(country.id), 'Country id is required.');
    assert(!countryIds.has(country.id), `Duplicate country id "${country.id}".`);
    countryIds.add(country.id);
    assertKnownCurrency(country.defaultCurrency, `Country ${country.id}`);
  }

  for (const region of dataset.regions) {
    assert(!regionIds.has(region.id), `Duplicate region id "${region.id}".`);
    regionIds.add(region.id);
    assert(countryIds.has(region.countryId), `Region ${region.id} references missing country "${region.countryId}".`);
  }

  for (const city of dataset.cities) {
    assert(!cityIds.has(city.id), `Duplicate city id "${city.id}".`);
    cityIds.add(city.id);
    assert(countryIds.has(city.countryId), `City ${city.id} references missing country "${city.countryId}".`);
    assert(regionIds.has(city.regionId), `City ${city.id} references missing region "${city.regionId}".`);
  }

  for (const neighbourhood of dataset.neighbourhoods) {
    assert(!neighbourhoodIds.has(neighbourhood.id), `Duplicate neighbourhood id "${neighbourhood.id}".`);
    neighbourhoodIds.add(neighbourhood.id);
    assert(cityIds.has(neighbourhood.cityId), `Neighbourhood ${neighbourhood.id} references missing city "${neighbourhood.cityId}".`);
  }

  for (const source of dataset.sources) {
    assert(!sourceIds.has(source.id), `Duplicate source id "${source.id}".`);
    sourceIds.add(source.id);
    assert(hasText(source.name), `Source ${source.id} must include name.`);
    assert(hasText(source.publisher), `Source ${source.id} must include publisher.`);
    assert(hasText(source.url), `Source ${source.id} must include url.`);
    assert(sourceTypes.includes(source.sourceType), `Source ${source.id} has unsupported sourceType "${source.sourceType}".`);
    assert(sourceVerificationStatuses.includes(source.verificationStatus), `Source ${source.id} has unsupported verificationStatus "${source.verificationStatus}".`);
    assert(updateFrequencies.includes(source.expectedUpdateFrequency), `Source ${source.id} has unsupported expectedUpdateFrequency "${source.expectedUpdateFrequency}".`);
    assert(source.reliabilityScore >= 0 && source.reliabilityScore <= 1, `Source ${source.id} reliabilityScore must be between 0 and 1.`);
    assert(source.categories.length > 0, `Source ${source.id} must declare at least one category.`);
    assert(source.geographicCoverage.length > 0, `Source ${source.id} must declare geographic coverage.`);

    for (const coverage of source.geographicCoverage) {
      assert(
        geographyCoverageTypes.includes(coverage.type),
        `Source ${source.id} uses unsupported geographic coverage type "${coverage.type}".`,
      );
      assert(coverage.ids.length > 0, `Source ${source.id} has empty geographic coverage ids.`);
      assert(hasText(coverage.label), `Source ${source.id} has empty geographic coverage label.`);
    }

    if (source.retrievedAt) {
      assert(!isFutureDate(source.retrievedAt), `Source ${source.id} retrievedAt cannot be in the future.`);
    }

    if (source.inspectedAt) {
      assert(!isFutureDate(source.inspectedAt), `Source ${source.id} inspectedAt cannot be in the future.`);
    }

    if (source.parserId) {
      assert(hasText(source.parserId), `Source ${source.id} parserId cannot be empty.`);
    }
  }

  for (const assumption of dataset.assumptions) {
    assert(hasText(assumption.id), 'Assumption id is required.');
    assert(hasText(assumption.name), `Assumption ${assumption.id} must include a name.`);
    assert(Number.isFinite(assumption.value), `Assumption ${assumption.id} must include a finite value.`);
    assert(hasText(assumption.unit), `Assumption ${assumption.id} must include a unit.`);
    assert(hasText(assumption.effectiveDate), `Assumption ${assumption.id} must include an effectiveDate.`);
    assert(!isFutureDate(assumption.effectiveDate), `Assumption ${assumption.id} effectiveDate cannot be in the future.`);
  }

  for (const formula of dataset.formulas) {
    assert(hasText(formula.id), 'Formula id is required.');
    assert(hasText(formula.name), `Formula ${formula.id} must include a name.`);
    assert(hasText(formula.expression), `Formula ${formula.id} must include an expression.`);
    assert(hasText(formula.description), `Formula ${formula.id} must include a description.`);
  }

  for (const basket of dataset.groceryBaskets) {
    assert(cityIds.has(basket.cityId), `Grocery basket ${basket.id} references missing city "${basket.cityId}".`);
    assert(basket.items.length > 0, `Grocery basket ${basket.id} must include items.`);
    assert(!isFutureDate(basket.reviewedAt), `Grocery basket ${basket.id} reviewedAt cannot be in the future.`);
    for (const item of basket.items) {
      assert(hasText(item.itemId), `Grocery basket ${basket.id} has an item without itemId.`);
      assert(item.quantity > 0, `Grocery basket ${basket.id} item ${item.itemId} must have a positive quantity.`);
      assert(item.unitPrice >= 0, `Grocery basket ${basket.id} item ${item.itemId} must have a non-negative unit price.`);
      assert(dataset.sources.some((source) => source.id === item.sourceId), `${basket.id}:${item.itemId} references missing source "${item.sourceId}".`);
      assert(!isFutureDate(item.effectiveDate), `${basket.id}:${item.itemId} effectiveDate cannot be in the future.`);
    }
  }

  for (const profile of dataset.utilityProfiles) {
    assert(cityIds.has(profile.cityId), `Utility profile ${profile.id} references missing city "${profile.cityId}".`);
    assert(profile.components.length > 0, `Utility profile ${profile.id} must include components.`);
    assert(!isFutureDate(profile.reviewedAt), `Utility profile ${profile.id} reviewedAt cannot be in the future.`);
    for (const component of profile.components) {
      assert(component.usage >= 0, `${profile.id}:${component.key} usage must be non-negative.`);
      assert(component.amount >= 0, `${profile.id}:${component.key} amount must be non-negative.`);
      assert(dataset.sources.some((source) => source.id === component.sourceId), `${profile.id}:${component.key} references missing source "${component.sourceId}".`);
    }
  }

  for (const evidence of dataset.editorialEvidence) {
    assert(cityIds.has(evidence.cityId), `Editorial evidence ${evidence.id} references missing city "${evidence.cityId}".`);
    assert(expenseCategoryIds.includes(evidence.categoryId), `Editorial evidence ${evidence.id} uses unsupported category "${evidence.categoryId}".`);
    assert(!isFutureDate(evidence.collectionDate), `Editorial evidence ${evidence.id} collectionDate cannot be in the future.`);
    assert(evidence.sourceIds.length >= 1, `Editorial evidence ${evidence.id} must include at least one source.`);
    for (const sourceId of evidence.sourceIds) {
      assert(dataset.sources.some((source) => source.id === sourceId), `${evidence.id} references missing source "${sourceId}".`);
    }
  }

  validateRentEvidence(dataset);

  for (const category of dataset.categories) {
    assert(expenseCategoryIds.includes(category.id), `Unsupported category definition "${category.id}".`);
  }

  for (const item of dataset.items) {
    assert(expenseItemIds.includes(item.id), `Unsupported item definition "${item.id}".`);
    assert(expenseCategoryIds.includes(item.categoryId), `Item ${item.id} has unsupported category "${item.categoryId}".`);
  }

  for (const observation of dataset.observations) {
    validateObservation(observation, dataset);
    const duplicateKey = [
      observation.cityId,
      observation.neighbourhoodId ?? 'citywide',
      observation.itemId,
      observation.sourceId,
      observation.effectiveAt,
    ].join('::');
    assert(!duplicateObservationKeys.has(duplicateKey), `Duplicate observation "${duplicateKey}".`);
    duplicateObservationKeys.add(duplicateKey);
    for (const assumptionId of observation.assumptionIds ?? []) {
      assert(dataset.assumptions.some((entry) => entry.id === assumptionId), `${observation.id} references missing assumption "${assumptionId}".`);
    }
    for (const observationId of observation.derivedFromObservationIds ?? []) {
      assert(dataset.observations.some((entry) => entry.id === observationId), `${observation.id} references missing derivedFromObservation "${observationId}".`);
    }
  }

  for (const snapshot of dataset.exchangeRates) {
    validateExchangeRate(snapshot, dataset);
  }

  for (const manifestEntry of dataset.sourceManifest) {
    assert(sourceIds.has(manifestEntry.sourceId), `Source manifest references missing source "${manifestEntry.sourceId}".`);
    assert(manifestEntry.appliesTo.length > 0, `Source manifest entry "${manifestEntry.sourceId}" must include appliesTo.`);
    assert(hasText(manifestEntry.rationale), `Source manifest entry "${manifestEntry.sourceId}" must include rationale.`);
  }

  for (const content of dataset.cityContent) {
    assert(cityIds.has(content.cityId), `City content references missing city "${content.cityId}".`);
    assert(content.faq.length >= 2, `${content.cityId} should include at least two FAQ items.`);
  }

  for (const comparison of dataset.featuredComparisons) {
    assert(cityIds.has(comparison.from), `Comparison ${comparison.slug} references missing from city "${comparison.from}".`);
    assert(cityIds.has(comparison.to), `Comparison ${comparison.slug} references missing to city "${comparison.to}".`);
  }

  assert(dataset.publicationThresholds.minimumCoreCategoryCoverage > 0, 'publicationThresholds.minimumCoreCategoryCoverage must be positive.');
  assert(dataset.publicationThresholds.minimumObservationCoverage > 0, 'publicationThresholds.minimumObservationCoverage must be positive.');
  assert(dataset.publicationThresholds.maximumIllustrativeShare >= 0, 'publicationThresholds.maximumIllustrativeShare cannot be negative.');
  assert(dataset.publicationThresholds.categoryThresholds.length > 0, 'publicationThresholds.categoryThresholds must not be empty.');
  assert(
    dataset.publicationThresholds.mandatoryCategoriesForIndexable.length > 0,
    'publicationThresholds.mandatoryCategoriesForIndexable must not be empty.',
  );

  return dataset;
}
