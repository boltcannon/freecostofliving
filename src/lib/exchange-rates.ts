import { costOfLivingDataset } from '../data/catalog';
import type { CurrencyCode } from '../data/schema';

export type ExchangeRateQuote = {
  amount: number;
  rateDate: string;
  sourceName: string;
};

function getLatestExchangeRateSnapshot() {
  const snapshots = [...costOfLivingDataset.exchangeRates].sort(
    (left, right) => new Date(right.rateDate).getTime() - new Date(left.rateDate).getTime(),
  );

  return snapshots[0];
}

function toBaseCurrency(amount: number, currency: CurrencyCode, rates: Partial<Record<CurrencyCode, number>>, baseCurrency: CurrencyCode) {
  if (currency === baseCurrency) return amount;
  const rate = rates[currency];
  if (!rate) {
    throw new Error(`Missing exchange rate for ${currency}.`);
  }
  return amount / rate;
}

function fromBaseCurrency(amount: number, currency: CurrencyCode, rates: Partial<Record<CurrencyCode, number>>, baseCurrency: CurrencyCode) {
  if (currency === baseCurrency) return amount;
  const rate = rates[currency];
  if (!rate) {
    throw new Error(`Missing exchange rate for ${currency}.`);
  }
  return amount * rate;
}

export function getConversionQuote(amount: number, from: CurrencyCode, to: CurrencyCode): ExchangeRateQuote {
  if (from === to) {
    return {
      amount,
      rateDate: 'Same currency',
      sourceName: 'No conversion needed',
    };
  }

  const snapshot = getLatestExchangeRateSnapshot();
  if (!snapshot) {
    throw new Error('No approved exchange-rate snapshot is available.');
  }

  const baseAmount = toBaseCurrency(amount, from, snapshot.rates, snapshot.baseCurrency);

  return {
    amount: fromBaseCurrency(baseAmount, to, snapshot.rates, snapshot.baseCurrency),
    rateDate: snapshot.rateDate,
    sourceName: snapshot.sourceName,
  };
}
