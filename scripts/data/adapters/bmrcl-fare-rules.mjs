function captureField(content, field) {
  const match = content.match(new RegExp(`^${field}=(.+)$`, 'm'));
  if (!match) {
    throw new Error(`Missing ${field} in the BMRCL fare snapshot.`);
  }
  return match[1].trim();
}

export const bmrclFareRulesAdapter = {
  sourceId: 'bmrcl-official-2026',
  parserId: 'bmrcl-fare-rules-v1',
  extension: 'txt',
  async fetchSnapshot() {
    throw new Error('BMRCL ingestion currently requires a reviewed manual snapshot path.');
  },
  transformSnapshot({ content, runId }) {
    const sourceUrl = captureField(content, 'SOURCE_URL');
    const observedAt = captureField(content, 'OBSERVED_AT');
    const singleTripFare = Number.parseFloat(captureField(content, 'SINGLE_TRIP_FARE_INR'));
    const workingDays = 22;
    const roundTrips = 2;
    const buffer = 1.18;
    const monthlyEstimate = Math.round(singleTripFare * workingDays * roundTrips * buffer);

    return {
      observations: [
        {
          id: `bengaluru-transport-single-trip-${runId}`,
          cityId: 'bengaluru',
          categoryId: 'transport',
          itemId: 'transport_single_trip_fare',
          sourceId: 'bmrcl-official-2026',
          sourceType: 'official_pricing',
          sourceName: 'Bangalore Metro Rail Corporation fare rules',
          sourceUrl,
          observedAt,
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: observedAt,
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.7,
          minValue: singleTripFare,
          maxValue: singleTripFare,
          medianValue: singleTripFare,
          currency: 'INR',
          notes:
            'Manual reviewed raw fare anchor from the official BMRCL fare-rules page. The page is Kannada-first, so this adapter intentionally stores only the reviewed raw numeric fare anchor.',
          verificationStatus: 'verified',
          coverage: 'city',
          anomalyFlags: [],
          derivedFromObservationIds: [],
          assumptionIds: [],
          formulaId: null,
        },
        {
          id: `bengaluru-transport-monthly-${runId}`,
          cityId: 'bengaluru',
          categoryId: 'transport',
          itemId: 'transport_monthly_pass',
          sourceId: 'bmrcl-official-2026',
          sourceType: 'official_pricing',
          sourceName: 'Bangalore Metro Rail Corporation fare rules',
          sourceUrl,
          observedAt,
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: observedAt,
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.64,
          minValue: Math.round(monthlyEstimate * 0.95),
          maxValue: Math.round(monthlyEstimate * 1.05),
          medianValue: monthlyEstimate,
          currency: 'INR',
          notes:
            'Derived monthly public-transport estimate from the official raw trip fare using the shared commute assumptions.',
          verificationStatus: 'derived',
          coverage: 'city',
          anomalyFlags: [],
          derivedFromObservationIds: [`bengaluru-transport-single-trip-${runId}`],
          assumptionIds: ['transport-working-days-monthly-v1', 'transport-round-trips-per-day-v1', 'transport-buffer-multiplier-v1'],
          formulaId: 'single_trip_fare * working_days * round_trips * buffer',
        },
      ],
      exchangeRates: [],
      rejected: [],
      transformNotes: [
        `Loaded reviewed raw BMRCL single-trip fare of INR ${singleTripFare.toFixed(2)}.`,
        `Derived monthly Bengaluru transport estimate of INR ${monthlyEstimate}.`,
      ],
    };
  },
};
