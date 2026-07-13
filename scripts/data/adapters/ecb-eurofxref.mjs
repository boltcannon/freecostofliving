function extractRate(currency, content) {
  const pattern = new RegExp(`<Cube\\s+currency=["']${currency}["']\\s+rate=["']([0-9.]+)["']\\s*\\/?>`, 'i');
  const match = content.match(pattern);
  if (!match) {
    throw new Error(`Missing ${currency} rate in ECB XML snapshot.`);
  }
  return Number.parseFloat(match[1]);
}

function extractRateDate(content) {
  const match = content.match(/<Cube\s+time=["']([0-9-]+)["']/i);
  if (!match) {
    throw new Error('Missing rate date in ECB XML snapshot.');
  }
  return match[1];
}

export const ecbEuroFxRefAdapter = {
  sourceId: 'ecb-eurofxref-daily',
  parserId: 'ecb-eurofxref-v1',
  extension: 'xml',
  async fetchSnapshot({ source }) {
    const response = await fetch(source.url, {
      headers: { 'user-agent': 'Mozilla/5.0 freecostofliving-ingestion/1.0' },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch ${source.url}: ${response.status}`);
    }

    return {
      content: await response.text(),
      contentType: response.headers.get('content-type') ?? 'application/xml',
    };
  },
  transformSnapshot({ content, runId, contentHash }) {
    const rateDate = extractRateDate(content);
    const usd = extractRate('USD', content);
    const gbp = extractRate('GBP', content);
    const inr = extractRate('INR', content);

    return {
      observations: [],
      exchangeRates: [
        {
          id: `ecb-rates-${rateDate}`,
          sourceId: 'ecb-eurofxref-daily',
          sourceName: 'ECB euro foreign exchange reference rates',
          sourceUrl: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
          baseCurrency: 'EUR',
          rateDate,
          retrievedAt: '2026-07-13',
          lastVerifiedAt: '2026-07-13',
          verificationStatus: 'verified',
          ingestionRunId: runId,
          contentHash,
          notes: 'Daily ECB reference rates cached for approved calculator conversions.',
          rates: {
            EUR: 1,
            USD: usd,
            GBP: gbp,
            INR: inr,
          },
        },
      ],
      rejected: [],
      transformNotes: [`Extracted ECB daily rates for USD=${usd}, GBP=${gbp}, INR=${inr} on ${rateDate}.`],
    };
  },
};
