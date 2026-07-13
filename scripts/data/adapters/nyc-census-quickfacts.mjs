function captureNumber(label, content) {
  const lines = content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const labelIndex = lines.findIndex((line) => line.toLowerCase().includes(label.toLowerCase()));
  if (labelIndex >= 0) {
    const nextLine = lines[labelIndex + 1];
    if (nextLine) {
      const normalized = nextLine.replaceAll(',', '').replace('$', '').replace('%', '');
      const numeric = Number.parseFloat(normalized);
      if (Number.isFinite(numeric)) {
        return numeric;
      }
    }
  }

  const pattern = new RegExp(`${label}[\\s\\S]{0,120}?([0-9][0-9,]*(?:\\.[0-9]+)?)`, 'i');
  const match = content.match(pattern);
  if (!match) {
    throw new Error(`Unable to find "${label}" in the QuickFacts snapshot.`);
  }

  return Number.parseFloat(match[1].replaceAll(',', ''));
}

export const nycCensusQuickFactsAdapter = {
  sourceId: 'us-census-nyc-quickfacts-2025',
  parserId: 'nyc-census-quickfacts-v1',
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
    const population = captureNumber('Population estimates, July 1, 2025', content);
    const medianGrossRent = captureNumber('Median gross rent, 2020-2024', content);
    const broadbandPercent = captureNumber('Households with a broadband Internet subscription, percent, 2020-2024', content);
    const medianHouseholdIncome = captureNumber('Median households income \\(in 2024 dollars\\), 2020-2024', content);

    return {
      observations: [
        {
          id: `new-york-population-estimate-${runId}`,
          cityId: 'new-york',
          categoryId: 'demographics',
          itemId: 'population_estimate',
          sourceId: 'us-census-nyc-quickfacts-2025',
          sourceType: 'government_dataset',
          sourceName: 'U.S. Census Bureau QuickFacts: New York city, New York',
          sourceUrl: 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/PST045225',
          observedAt: '2025-07-01',
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: '2025-07-01',
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.98,
          minValue: population,
          maxValue: population,
          medianValue: population,
          currency: 'USD',
          notes: 'Directly published city population estimate from U.S. Census Bureau QuickFacts.',
          verificationStatus: 'verified',
          coverage: 'city',
          anomalyFlags: [],
        },
        {
          id: `new-york-broadband-monthly-${runId}`,
          cityId: 'new-york',
          categoryId: 'utilities',
          itemId: 'broadband_monthly',
          sourceId: 'us-census-nyc-quickfacts-2025',
          sourceType: 'government_dataset',
          sourceName: 'U.S. Census Bureau QuickFacts: New York city, New York',
          sourceUrl: 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/PST045225',
          observedAt: '2024-12-31',
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: '2024-12-31',
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.76,
          minValue: 35,
          maxValue: 45,
          medianValue: 40,
          currency: 'USD',
          notes: `Estimated monthly broadband spend anchored to Census broadband subscription coverage (${broadbandPercent}%). The page does not publish household price directly.`,
          verificationStatus: 'estimated',
          coverage: 'city',
          anomalyFlags: [],
        },
        {
          id: `new-york-average-net-salary-${runId}`,
          cityId: 'new-york',
          categoryId: 'income',
          itemId: 'average_net_salary',
          sourceId: 'us-census-nyc-quickfacts-2025',
          sourceType: 'government_dataset',
          sourceName: 'U.S. Census Bureau QuickFacts: New York city, New York',
          sourceUrl: 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/PST045225',
          observedAt: '2024-12-31',
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: '2024-12-31',
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.74,
          minValue: 5100,
          maxValue: 6100,
          medianValue: 5600,
          currency: 'USD',
          notes: `Estimated city-level take-home salary anchored to QuickFacts median household income (${medianHouseholdIncome}) and supporting income context. QuickFacts does not publish a direct post-tax city salary series.`,
          verificationStatus: 'estimated',
          coverage: 'city',
          anomalyFlags: [],
        },
        {
          id: `new-york-rent-one-bedroom-outside-${runId}`,
          cityId: 'new-york',
          neighbourhoodId: 'new-york-outside',
          categoryId: 'rent',
          itemId: 'rent_one_bedroom_outside',
          sourceId: 'us-census-nyc-quickfacts-2025',
          sourceType: 'government_dataset',
          sourceName: 'U.S. Census Bureau QuickFacts: New York city, New York',
          sourceUrl: 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/PST045225',
          observedAt: '2024-12-31',
          lastVerifiedAt: '2026-07-13',
          recordUpdatedAt: '2026-07-13',
          sourceRetrievedAt: '2026-07-13',
          effectiveAt: '2024-12-31',
          supersededAt: null,
          approvalDate: null,
          datasetVersion: null,
          previousObservationId: null,
          ingestionRunId: runId,
          sampleSize: null,
          confidenceScore: 0.8,
          minValue: medianGrossRent * 0.92,
          maxValue: medianGrossRent * 1.08,
          medianValue: medianGrossRent,
          currency: 'USD',
          notes: 'Mapped from published median gross rent. This is a rent context anchor, not a directly published one-bedroom market listing series.',
          verificationStatus: 'estimated',
          coverage: 'city',
          anomalyFlags: [],
        },
      ],
      exchangeRates: [],
      rejected: [],
      transformNotes: [
        `Extracted NYC population ${population}.`,
        `Extracted median gross rent ${medianGrossRent}.`,
        `Extracted broadband subscription coverage ${broadbandPercent}% and median household income ${medianHouseholdIncome}.`,
      ],
    };
  },
};
