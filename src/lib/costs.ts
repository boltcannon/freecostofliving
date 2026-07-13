import { calculateBudgetFromBase } from './cost-formulas';
import { getConversionQuote } from './exchange-rates';
import { getCityBySlug, type CityData, type CurrencyCode } from '../data/cities';

export { getCityBySlug } from '../data/cities';

export type CalculatorInput = {
  citySlug: string;
  currency: CurrencyCode;
  householdType: 'student' | 'single' | 'couple' | 'family';
  adults: number;
  children: number;
  housingPreference: 'shared' | 'outside' | 'centre';
  bedroomRequirement?: 'auto' | 'studio' | '1' | '2' | '3';
  furnishingPreference?: 'either' | 'unfurnished' | 'furnished';
  locationPreference?: 'budget' | 'moderate' | 'comfortable';
  lifestyleLevel: 'budget' | 'moderate' | 'comfortable';
  eatingOutFrequency: 'rarely' | 'weekly' | 'frequently';
  transportPreference: 'public' | 'mixed' | 'car';
  monthlyIncome: number;
};

export function formatCurrency(amount: number, currency: CurrencyCode) {
  const fractionDigits = Number.isInteger(amount) ? 0 : Math.abs(amount) >= 100 ? 1 : 2;

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(amount);
}

export function convertCurrency(amount: number, from: CurrencyCode, to: CurrencyCode) {
  return getConversionQuote(amount, from, to).amount;
}

function clampWholeNumber(value: number, fallback: number, minimum = 0) {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.max(minimum, Math.round(value));
}

function clampAmount(value: number, fallback = 0, minimum = 0) {
  if (!Number.isFinite(value)) {
    return fallback;
  }

  return Math.max(minimum, value);
}

function normalizeInput(input: CalculatorInput): CalculatorInput {
  return {
    ...input,
    adults: clampWholeNumber(input.adults, 1, 1),
    children: clampWholeNumber(input.children, 0, 0),
    bedroomRequirement: input.bedroomRequirement ?? 'auto',
    furnishingPreference: input.furnishingPreference ?? 'unfurnished',
    locationPreference: input.locationPreference ?? 'budget',
    monthlyIncome: clampAmount(input.monthlyIncome, 0, 0),
  };
}

export function estimateBudget(input: CalculatorInput) {
  const normalized = normalizeInput(input);
  const city = getCityBySlug(normalized.citySlug);

  if (!city) {
    throw new Error(`Unknown city slug: ${normalized.citySlug}`);
  }

  const calculated = calculateBudgetFromBase(city, normalized);

  const toCurrency = (amount: number) => getConversionQuote(amount, city.currency, normalized.currency);
  const monthlyCostQuote = toCurrency(calculated.monthlyCost);
  const annualCostQuote = toCurrency(calculated.annualCost);
  const recommendedSalaryQuote = toCurrency(calculated.recommendedSalary);
  const monthlySavingsQuote = toCurrency(calculated.monthlySavings);
  const housingQuote = toCurrency(calculated.breakdown.housing);
  const foodQuote = toCurrency(calculated.breakdown.food);
  const transportQuote = toCurrency(calculated.breakdown.transport);
  const utilitiesQuote = toCurrency(calculated.breakdown.utilities);
  const healthcareQuote = toCurrency(calculated.breakdown.healthcare);
  const leisureQuote = toCurrency(calculated.breakdown.leisure);

  return {
    city,
    monthlyCost: monthlyCostQuote.amount,
    annualCost: annualCostQuote.amount,
    recommendedSalary: recommendedSalaryQuote.amount,
    monthlySavings: monthlySavingsQuote.amount,
    incomeSpent: calculated.incomeSpent,
    affordability: calculated.affordability,
    conversion: {
      rateDate: monthlyCostQuote.rateDate,
      sourceName: monthlyCostQuote.sourceName,
      applied: city.currency !== normalized.currency,
    },
    breakdown: {
      housing: housingQuote.amount,
      food: foodQuote.amount,
      transport: transportQuote.amount,
      utilities: utilitiesQuote.amount,
      healthcare: healthcareQuote.amount,
      leisure: leisureQuote.amount,
    },
  };
}

export function buildComparisonSummary(from: CityData, to: CityData) {
  const fromInInr = convertCurrency(from.monthlyCosts.single, from.currency, 'INR');
  const toInInr = convertCurrency(to.monthlyCosts.single, to.currency, 'INR');
  const change = ((toInInr - fromInInr) / fromInInr) * 100;

  return {
    percentage: Math.abs(change),
    direction: change <= 0 ? 'cheaper' : 'more expensive',
    salaryGap:
      convertCurrency(to.salary.recommended, to.currency, 'INR') -
      convertCurrency(from.salary.recommended, from.currency, 'INR'),
  };
}
