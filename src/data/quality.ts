import type { PriceObservation, VerificationStatus } from './schema';

export type DataQualityBreakdown = {
  freshness: number;
  sourceReliability: number;
  sampleSize: number;
  support: number;
  variance: number;
  verification: number;
  completeness: number;
};

export type DataQualityResult = {
  score: number;
  label: 'High confidence' | 'Moderate confidence' | 'Limited confidence' | 'Illustrative estimate';
  breakdown: DataQualityBreakdown;
};

function clampScore(value: number) {
  return Math.max(0, Math.min(1, value));
}

function daysBetween(fromIso: string, toIso: string) {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime();
  return Math.max(0, Math.round((to - from) / 86400000));
}

function verificationWeight(status: VerificationStatus) {
  if (status === 'verified') return 1;
  if (status === 'approved') return 0.88;
  if (status === 'derived') return 0.78;
  if (status === 'estimated') return 0.55;
  if (status === 'user_submitted') return 0.45;
  if (status === 'illustrative') return 0.2;
  return 0;
}

export function scoreObservationQuality(
  observation: PriceObservation,
  supportingObservationCount: number,
  expectedObservationCount: number,
  referenceDate = '2026-07-13',
) {
  const ageInDays = daysBetween(observation.lastVerifiedAt, referenceDate);
  const freshness =
    ageInDays <= 90 ? 1 : ageInDays <= 180 ? 0.82 : ageInDays <= 365 ? 0.62 : ageInDays <= 540 ? 0.35 : 0.12;
  const sampleSize = observation.sampleSize == null ? 0.35 : observation.sampleSize >= 500 ? 1 : observation.sampleSize >= 100 ? 0.8 : observation.sampleSize >= 25 ? 0.6 : 0.42;
  const support = expectedObservationCount <= 0 ? 0 : clampScore(supportingObservationCount / expectedObservationCount);
  const variance =
    observation.medianValue == null || observation.minValue == null || observation.maxValue == null || observation.medianValue === 0
      ? 0.45
      : clampScore(1 - (observation.maxValue - observation.minValue) / Math.max(observation.medianValue * 2, 1));
  const verification = verificationWeight(observation.verificationStatus);
  const completeness =
    observation.medianValue == null
      ? 0
      : observation.minValue != null && observation.maxValue != null
        ? 1
        : 0.6;

  const score =
    freshness * 0.2 +
    clampScore(observation.confidenceScore) * 0.18 +
    sampleSize * 0.12 +
    support * 0.1 +
    variance * 0.1 +
    verification * 0.2 +
    completeness * 0.1;

  return clampScore(score);
}

export function summarizeCityDataQuality(
  observations: PriceObservation[],
  expectedObservationCount: number,
  referenceDate = '2026-07-13',
): DataQualityResult {
  if (observations.length === 0) {
    return {
      score: 0,
      label: 'Illustrative estimate',
      breakdown: {
        freshness: 0,
        sourceReliability: 0,
        sampleSize: 0,
        support: 0,
        variance: 0,
        verification: 0,
        completeness: 0,
      },
    };
  }

  const scores = observations.map((observation) =>
    scoreObservationQuality(observation, observations.filter((entry) => entry.itemId === observation.itemId).length, expectedObservationCount, referenceDate),
  );
  const freshness = observations.reduce((sum, observation) => sum + scoreObservationQuality(observation, 1, expectedObservationCount, referenceDate), 0) / observations.length;
  const sourceReliability = observations.reduce((sum, observation) => sum + observation.confidenceScore, 0) / observations.length;
  const sampleSize =
    observations.reduce((sum, observation) => sum + (observation.sampleSize == null ? 0.35 : observation.sampleSize >= 500 ? 1 : observation.sampleSize >= 100 ? 0.8 : observation.sampleSize >= 25 ? 0.6 : 0.42), 0) /
    observations.length;
  const support = clampScore(observations.length / Math.max(expectedObservationCount, 1));
  const variance =
    observations.reduce((sum, observation) => {
      if (observation.medianValue == null || observation.minValue == null || observation.maxValue == null || observation.medianValue === 0) {
        return sum + 0.45;
      }
      return sum + clampScore(1 - (observation.maxValue - observation.minValue) / Math.max(observation.medianValue * 2, 1));
    }, 0) / observations.length;
  const verification =
    observations.reduce((sum, observation) => sum + verificationWeight(observation.verificationStatus), 0) / observations.length;
  const completeness =
    observations.reduce((sum, observation) => {
      if (observation.medianValue == null) return sum;
      return sum + (observation.minValue != null && observation.maxValue != null ? 1 : 0.6);
    }, 0) / observations.length;

  const score = scores.reduce((sum, value) => sum + value, 0) / scores.length;
  const hasEnoughVerifiedSupport = observations.filter((observation) => observation.verificationStatus === 'verified').length >= 4;

  let label: DataQualityResult['label'];
  if (score >= 0.85 && hasEnoughVerifiedSupport && verification >= 0.9) {
    label = 'High confidence';
  } else if (score >= 0.68 && verification >= 0.55) {
    label = 'Moderate confidence';
  } else if (score >= 0.45 && verification >= 0.35) {
    label = 'Limited confidence';
  } else {
    label = 'Illustrative estimate';
  }

  return {
    score: clampScore(score),
    label,
    breakdown: {
      freshness: clampScore(freshness),
      sourceReliability: clampScore(sourceReliability),
      sampleSize: clampScore(sampleSize),
      support,
      variance: clampScore(variance),
      verification: clampScore(verification),
      completeness: clampScore(completeness),
    },
  };
}
