function matchCurrencyAmount(pattern, content) {
  const match = content.match(pattern);
  if (!match) {
    throw new Error('Unable to find expected MTA fare text in the raw snapshot.');
  }
  return Number.parseFloat(match[1]);
}

export const mtaFaresAdapter = {
  sourceId: 'mta-fares-2026',
  parserId: 'mta-fares-v1',
  extension: 'html',
  async fetchSnapshot({ source }) {
    const response = await fetch(source.url, {
      headers: { 'user-agent': 'Mozilla/5.0 freecostofliving-ingestion/1.0' },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${source.url}: ${response.status}`);
    }

    return {
      content: await response.text(),
      contentType: response.headers.get('content-type') ?? 'text/html',
    };
  },
  transformSnapshot({ content, runId }) {
    const baseFare = matchCurrencyAmount(/The fare is\s*(?:<strong>)?\$([0-9]+(?:\.[0-9]+)?)(?:<\/strong>)?\s*for most riders/i, content);

    return {
      observations: [
        {
          id: `new-york-transport-monthly-pass-${runId}`,
          cityId: 'new-york',
          categoryId: 'transport',
          itemId: 'transport_monthly_pass',
          sourceId: 'mta-fares-2026',
          sourceType: 'official_pricing',
          sourceName: 'Metropolitan Transportation Authority fares and tolls',
          sourceUrl: 'https://www.mta.info/fares-tolls',
          observedAt: '2026-07-13',
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: '2026-07-13',
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.88,
          minValue: Math.round(baseFare * 40 * 0.95),
          maxValue: Math.round(baseFare * 50 * 1.05),
          medianValue: Math.round(baseFare * 46),
          currency: 'USD',
          notes:
            'Derived recurring monthly transit estimate anchored to the official published MTA subway and bus base fare. This remains an estimated monthly spend, not a literal monthly pass product.',
          verificationStatus: 'estimated',
          coverage: 'city',
          anomalyFlags: [],
        },
      ],
      exchangeRates: [],
      rejected: [],
      transformNotes: [`Extracted published MTA base fare $${baseFare.toFixed(2)} and mapped it to an estimated monthly transit observation.`],
    };
  },
};
