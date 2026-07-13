import type {
  CityPublication,
  ComparisonPublication,
  CostOfLivingDataset,
  ExpenseItemId,
  PriceObservation,
  PublicationCategorySummary,
  PublicationThresholds,
} from './schema';
import { scoreObservationQuality, summarizeCityDataQuality } from './quality';

const validSourceVerificationStatuses = new Set(['verified', 'editorial', 'unverified']);
const publicationReadyStatuses = new Set(['verified', 'approved']);

function observationRank(observation: PriceObservation) {
  if (observation.verificationStatus === 'verified') return 6;
  if (observation.verificationStatus === 'approved') return 5;
  if (observation.verificationStatus === 'derived') return 4;
  if (observation.verificationStatus === 'estimated') return 3;
  if (observation.verificationStatus === 'illustrative') return 2;
  return 1;
}

function byBestObservation(a: PriceObservation, b: PriceObservation) {
  const verificationDifference = observationRank(b) - observationRank(a);
  if (verificationDifference !== 0) return verificationDifference;
  return new Date(b.lastVerifiedAt).getTime() - new Date(a.lastVerifiedAt).getTime();
}

function getBestObservation(observations: PriceObservation[], itemId: ExpenseItemId) {
  return observations.filter((observation) => observation.itemId === itemId).sort(byBestObservation)[0];
}

function ageInDays(dateValue: string, referenceDate: string) {
  return Math.max(0, Math.round((new Date(referenceDate).getTime() - new Date(dateValue).getTime()) / 86400000));
}

function formulaExists(dataset: CostOfLivingDataset, formulaId: string | null | undefined) {
  return formulaId != null && dataset.formulas.some((formula) => formula.id === formulaId && formula.reproducible);
}

function assumptionReviewReady(dataset: CostOfLivingDataset, assumptionIds: string[]) {
  return assumptionIds.every((assumptionId) =>
    dataset.assumptions.some((assumption) => assumption.id === assumptionId && assumption.reviewStatus === 'approved'),
  );
}

function sourceReady(dataset: CostOfLivingDataset, observation: PriceObservation) {
  const source = dataset.sources.find((entry) => entry.id === observation.sourceId);
  return Boolean(source && validSourceVerificationStatuses.has(source.verificationStatus));
}

function observationQualifiesByVerification(dataset: CostOfLivingDataset, observation: PriceObservation) {
  return publicationReadyStatuses.has(observation.verificationStatus) && sourceReady(dataset, observation);
}

function observationQualifiesByDerivation(dataset: CostOfLivingDataset, observation: PriceObservation, maximumAgeDays: number) {
  if (observation.verificationStatus !== 'derived') return false;
  if (!sourceReady(dataset, observation)) return false;
  if (!formulaExists(dataset, observation.formulaId)) return false;
  if (!assumptionReviewReady(dataset, observation.assumptionIds ?? [])) return false;
  if ((observation.derivedFromObservationIds ?? []).length === 0) return false;

  return (observation.derivedFromObservationIds ?? []).every((derivedObservationId) => {
    const sourceObservation = dataset.observations.find((entry) => entry.id === derivedObservationId);
    return Boolean(
      sourceObservation &&
        sourceObservation.verificationStatus !== 'illustrative' &&
        observationQualifiesByVerification(dataset, sourceObservation) &&
        ageInDays(sourceObservation.lastVerifiedAt, dataset.generatedAt) <= maximumAgeDays,
    );
  });
}

function buildCategorySummary(
  dataset: CostOfLivingDataset,
  observations: PriceObservation[],
  thresholds: PublicationThresholds,
  categoryThreshold: PublicationThresholds['categoryThresholds'][number],
): PublicationCategorySummary {
  const bestObservations = categoryThreshold.itemIds
    .map((itemId) => getBestObservation(observations, itemId))
    .filter((observation): observation is PriceObservation => observation != null);
  const missingItems = categoryThreshold.itemIds.filter(
    (itemId) => !bestObservations.some((observation) => observation.itemId === itemId && observation.medianValue != null),
  );
  const freshnessDays =
    bestObservations.length === 0
      ? null
      : Math.max(...bestObservations.map((observation) => ageInDays(observation.lastVerifiedAt, dataset.generatedAt)));
  const coverageScore = categoryThreshold.itemIds.length === 0 ? 0 : (categoryThreshold.itemIds.length - missingItems.length) / categoryThreshold.itemIds.length;
  const confidenceScore =
    bestObservations.length === 0
      ? 0
      : bestObservations.reduce(
          (sum, observation) => sum + scoreObservationQuality(observation, 1, categoryThreshold.itemIds.length, dataset.generatedAt),
          0,
        ) / bestObservations.length;
  const qualifiesByVerification = bestObservations.some((observation) => observationQualifiesByVerification(dataset, observation));
  const qualifiesByDerivation = bestObservations.some((observation) =>
    observationQualifiesByDerivation(dataset, observation, categoryThreshold.maximumAgeDays),
  );
  const minimumConfidenceScore =
    thresholds.categoryConfidenceFloors[categoryThreshold.key] ??
    categoryThreshold.minimumConfidenceScore ??
    thresholds.minimumMandatoryCategoryConfidence;
  const staleForPreview = freshnessDays == null ? true : freshnessDays > thresholds.maximumCoreAgeDaysForPreview;
  const staleForIndexable = freshnessDays == null ? true : freshnessDays > categoryThreshold.maximumAgeDays;
  const hasAllRequiredItems = missingItems.length === 0;
  const qualifiesForIndexable =
    (!categoryThreshold.mandatoryForIndexable || hasAllRequiredItems || Boolean(categoryThreshold.allowIncompleteForIndexable)) &&
    coverageScore > 0 &&
    confidenceScore >= minimumConfidenceScore &&
    !staleForIndexable &&
    (qualifiesByVerification || qualifiesByDerivation);

  let limitationNote: string | null = null;
  if (!hasAllRequiredItems) {
    limitationNote = `Missing ${missingItems.join(', ')}.`;
  } else if (staleForIndexable) {
    limitationNote = `${categoryThreshold.label} exceeds its freshness window.`;
  } else if (confidenceScore < minimumConfidenceScore) {
    limitationNote = `${categoryThreshold.label} is below the required confidence floor.`;
  } else if (!(qualifiesByVerification || qualifiesByDerivation)) {
    limitationNote = `${categoryThreshold.label} is still estimate-led rather than verified or reproducibly derived.`;
  }

  return {
    key: categoryThreshold.key,
    label: categoryThreshold.label,
    itemIds: categoryThreshold.itemIds,
    mandatoryForIndexable: categoryThreshold.mandatoryForIndexable,
    allowIncompleteForIndexable: Boolean(categoryThreshold.allowIncompleteForIndexable),
    maximumAgeDays: categoryThreshold.maximumAgeDays,
    minimumConfidenceScore,
    observationIds: observations
      .filter((observation) => categoryThreshold.itemIds.includes(observation.itemId))
      .map((observation) => observation.id),
    bestObservationIds: bestObservations.map((observation) => observation.id),
    freshnessDays,
    staleForPreview,
    staleForIndexable,
    confidenceScore: Number(confidenceScore.toFixed(3)),
    coverageScore: Number(coverageScore.toFixed(3)),
    hasAllRequiredItems,
    qualifiesByVerification,
    qualifiesByDerivation,
    qualifiesForIndexable,
    missingItems,
    limitationNote,
  };
}

function determineState(input: {
  thresholds: PublicationThresholds;
  completenessScore: number;
  observationCoverage: number;
  illustrativeShare: number;
  confidenceScore: number;
  qualifyingCategoryCount: number;
  stalePreview: boolean;
  staleIndexable: boolean;
  invalidSourceIds: string[];
  mandatoryFailures: string[];
}) {
  const {
    thresholds,
    completenessScore,
    observationCoverage,
    illustrativeShare,
    confidenceScore,
    qualifyingCategoryCount,
    stalePreview,
    staleIndexable,
    invalidSourceIds,
    mandatoryFailures,
  } = input;

  if (invalidSourceIds.length > 0 || completenessScore < 0.4 || observationCoverage < 0.35) {
    return {
      state: 'blocked' as const,
      reason:
        invalidSourceIds.length > 0
          ? 'One or more observations reference invalid or unusable source records.'
          : 'Too many mandatory categories are missing to publish responsibly.',
    };
  }

  if (stalePreview) {
    return {
      state: 'stale' as const,
      reason: 'At least one mandatory category has exceeded the freshness window for public preview.',
    };
  }

  if (completenessScore < 0.5 || observationCoverage < 0.5 || confidenceScore < 0.3) {
    return {
      state: 'draft' as const,
      reason: 'The city still needs broader category coverage before it should be shown publicly.',
    };
  }

  const qualifiesForIndexable =
    completenessScore >= thresholds.minimumCoreCategoryCoverage &&
    observationCoverage >= thresholds.minimumObservationCoverage &&
    confidenceScore >= thresholds.minimumConfidenceScore &&
    illustrativeShare <= thresholds.maximumIllustrativeShare &&
    qualifyingCategoryCount >= thresholds.minimumVerifiedOrDerivedCoreCategoriesForIndexable &&
    mandatoryFailures.length === 0 &&
    !staleIndexable;

  if (qualifiesForIndexable) {
    return {
      state: 'indexable' as const,
      reason: 'The city passes the configured indexing thresholds and category-level confidence floors.',
    };
  }

  if (
    completenessScore >= thresholds.minimumCoreCategoryCoverage &&
    observationCoverage >= thresholds.minimumObservationCoverage &&
    qualifyingCategoryCount >= thresholds.minimumVerifiedOrDerivedCoreCategoriesForReview
  ) {
    return {
      state: 'authoritative-review-required' as const,
      reason:
        mandatoryFailures.length > 0
          ? `The city is close to publishable, but mandatory categories still fail: ${mandatoryFailures.join(', ')}.`
          : 'The city is close to publishable, but it still needs stronger editorial or legal review before indexing.',
    };
  }

  return {
    state: 'limited-preview' as const,
    reason: 'The city is useful for planning, but too much of the current estimate remains weak or incomplete at category level.',
  };
}

export function evaluateCityPublication(dataset: CostOfLivingDataset, cityId: string): CityPublication {
  const observations = dataset.observations.filter(
    (observation) => observation.cityId === cityId && observation.supersededAt == null,
  );
  const categorySummaries = dataset.publicationThresholds.categoryThresholds.map((categoryThreshold) =>
    buildCategorySummary(dataset, observations, dataset.publicationThresholds, categoryThreshold),
  );
  const completedCategories = categorySummaries.filter((entry) => entry.hasAllRequiredItems);
  const missingCoreItems = categorySummaries.flatMap((entry) => entry.missingItems);
  const missingCoreCategories = categorySummaries.filter((entry) => !entry.hasAllRequiredItems).map((entry) => entry.label);
  const qualifyingCategories = categorySummaries.filter(
    (entry) => entry.qualifiesByVerification || entry.qualifiesByDerivation,
  );
  const verifiedOrDerivedCoreCategories = qualifyingCategories.map((entry) => entry.label);
  const mandatorySummaries = categorySummaries.filter((entry) =>
    dataset.publicationThresholds.mandatoryCategoriesForIndexable.includes(entry.key),
  );
  const quality = summarizeCityDataQuality(observations, dataset.items.length, dataset.generatedAt);
  const illustrativeShare =
    observations.length === 0
      ? 1
      : observations.filter((observation) => observation.verificationStatus === 'illustrative').length / observations.length;
  const completenessScore = completedCategories.length / Math.max(categorySummaries.length, 1);
  const observationCoverage = observations.length / dataset.items.length;
  const mandatoryDates = mandatorySummaries
    .flatMap((entry) =>
      entry.bestObservationIds
        .map((observationId) => observations.find((observation) => observation.id === observationId)?.lastVerifiedAt)
        .filter((dateValue): dateValue is string => dateValue != null),
    )
    .sort();
  const stalestCoreDate = mandatoryDates[0] ?? null;
  const freshestCoreDate = mandatoryDates.at(-1) ?? null;
  const stalePreview = mandatorySummaries.some((entry) => entry.staleForPreview);
  const staleIndexable = mandatorySummaries.some((entry) => entry.staleForIndexable);
  const invalidSourceIds = [
    ...new Set(
      categorySummaries
        .flatMap((entry) => entry.bestObservationIds)
        .map((observationId) => observations.find((observation) => observation.id === observationId))
        .filter((observation): observation is PriceObservation => observation != null)
        .map((observation) => dataset.sources.find((source) => source.id === observation.sourceId))
        .filter((source) => !source || !validSourceVerificationStatuses.has(source.verificationStatus))
        .map((source) => source?.id ?? 'missing-source'),
    ),
  ];
  const mandatoryCategoryFailures = mandatorySummaries
    .filter((entry) => !entry.qualifiesForIndexable)
    .map((entry) => `${entry.label}${entry.limitationNote ? ` (${entry.limitationNote})` : ''}`);

  const stateDecision = determineState({
    thresholds: dataset.publicationThresholds,
    completenessScore,
    observationCoverage,
    illustrativeShare,
    confidenceScore: quality.score,
    qualifyingCategoryCount: qualifyingCategories.length,
    stalePreview,
    staleIndexable,
    invalidSourceIds,
    mandatoryFailures: mandatoryCategoryFailures,
  });

  const publicPage = stateDecision.state !== 'draft' && stateDecision.state !== 'blocked';

  return {
    cityId,
    state: stateDecision.state,
    reason: stateDecision.reason,
    confidenceScore: Number(quality.score.toFixed(3)),
    completenessScore: Number(completenessScore.toFixed(3)),
    observationCoverage: Number(observationCoverage.toFixed(3)),
    illustrativeShare: Number(illustrativeShare.toFixed(3)),
    freshestCoreDate,
    stalestCoreDate,
    verifiedOrDerivedCoreCategories,
    missingCoreCategories,
    missingCoreItems,
    invalidSourceIds,
    mandatoryCategoryFailures,
    categorySummaries,
    indexable: stateDecision.state === 'indexable',
    publicPage,
    noindex: stateDecision.state !== 'indexable',
  };
}

export function evaluateAllCityPublications(dataset: CostOfLivingDataset) {
  return dataset.cities.map((city) => evaluateCityPublication(dataset, city.id));
}

export function evaluateComparisonPublications(
  dataset: CostOfLivingDataset,
  cityPublications = evaluateAllCityPublications(dataset),
): ComparisonPublication[] {
  return dataset.featuredComparisons.map((comparison) => {
    const fromPublication = cityPublications.find((entry) => entry.cityId === comparison.from);
    const toPublication = cityPublications.find((entry) => entry.cityId === comparison.to);

    if (!fromPublication || !toPublication) {
      return {
        slug: comparison.slug,
        fromCityId: comparison.from,
        toCityId: comparison.to,
        state: 'blocked',
        reason: 'One or both cities are missing a publication evaluation.',
        indexable: false,
      };
    }

    if (fromPublication.state === 'indexable' && toPublication.state === 'indexable') {
      return {
        slug: comparison.slug,
        fromCityId: comparison.from,
        toCityId: comparison.to,
        state: 'indexable',
        reason: 'Both cities pass the configured indexing thresholds.',
        indexable: true,
      };
    }

    if (fromPublication.publicPage && toPublication.publicPage) {
      return {
        slug: comparison.slug,
        fromCityId: comparison.from,
        toCityId: comparison.to,
        state: 'interactive-preview',
        reason: 'Both cities can be previewed, but at least one city is not indexable yet.',
        indexable: false,
      };
    }

    return {
      slug: comparison.slug,
      fromCityId: comparison.from,
      toCityId: comparison.to,
      state: 'blocked',
      reason: 'One or both cities are blocked from public comparison pages.',
      indexable: false,
    };
  });
}
