import { estimateBudget, formatCurrency } from '../lib/costs';
import type { CurrencyCode } from '../data/cities';

function parsePositiveInteger(value: string | null | undefined, fallback: number, min = 0) {
  const parsed = Number.parseInt(value ?? '', 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, parsed);
}

function parseNumber(value: string | null | undefined, fallback: number, min = 0) {
  const parsed = Number(value ?? '');
  if (!Number.isFinite(parsed)) return fallback;
  return Math.max(min, parsed);
}

function humanizeSourceTypes(values: string[]) {
  return values.map((value) => value.replaceAll('_', ' ')).join(', ');
}

document.querySelectorAll<HTMLElement>('[data-calculator-root]').forEach((root) => {
  const mode = (root.dataset.mode as 'cost' | 'salary' | undefined) ?? 'cost';
  const readField = (field: string) => root.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-field="${field}"]`);
  const output = (field: string) => root.querySelector<HTMLElement>(`[data-output="${field}"]`);
  const breakdownTargets = Object.fromEntries(
    [...root.querySelectorAll<HTMLElement>('[data-breakdown]')].map((node) => [node.dataset.breakdown ?? '', node]),
  );

  const statusMessage = output('statusMessage');
  const srSummary = output('srSummary');

  const update = () => {
    const adults = parsePositiveInteger(readField('adults')?.value, 1, 1);
    const children = parsePositiveInteger(readField('children')?.value, 0, 0);
    const monthlyIncome = parseNumber(readField('monthlyIncome')?.value, 0, 0);
    const citySlug = readField('citySlug')?.value ?? 'mumbai';
    const currency = (readField('currency')?.value ?? 'INR') as CurrencyCode;
    const householdType = (readField('householdType')?.value ?? 'single') as
      | 'student'
      | 'single'
      | 'couple'
      | 'family';
    const housingPreference = (readField('housingPreference')?.value ?? 'outside') as
      | 'shared'
      | 'outside'
      | 'centre';
    const bedroomRequirement = (readField('bedroomRequirement')?.value ?? 'auto') as
      | 'auto'
      | 'studio'
      | '1'
      | '2'
      | '3';
    const furnishingPreference = (readField('furnishingPreference')?.value ?? 'unfurnished') as
      | 'either'
      | 'unfurnished'
      | 'furnished';
    const locationPreference = (readField('locationPreference')?.value ?? 'budget') as
      | 'budget'
      | 'moderate'
      | 'comfortable';
    const lifestyleLevel = (readField('lifestyleLevel')?.value ?? 'moderate') as
      | 'budget'
      | 'moderate'
      | 'comfortable';
    const eatingOutFrequency = (readField('eatingOutFrequency')?.value ?? 'weekly') as
      | 'rarely'
      | 'weekly'
      | 'frequently';
    const transportPreference = (readField('transportPreference')?.value ?? 'public') as
      | 'public'
      | 'mixed'
      | 'car';

    const result = estimateBudget({
      citySlug,
      currency,
      householdType,
      adults,
      children,
      housingPreference,
      bedroomRequirement,
      furnishingPreference,
      locationPreference,
      lifestyleLevel,
      eatingOutFrequency,
      transportPreference,
      monthlyIncome,
    });

    output('monthlyCost')!.textContent = formatCurrency(result.monthlyCost, currency);
    output('annualCost')!.textContent = formatCurrency(result.annualCost, currency);
    output('recommendedSalary')!.textContent = formatCurrency(result.recommendedSalary, currency);
    output('monthlySavings')!.textContent =
      mode === 'salary' && monthlyIncome <= 0
        ? 'Add income'
        : formatCurrency(result.monthlySavings, currency);
    output('incomeSpent')!.textContent = monthlyIncome > 0 ? result.incomeSpent.toFixed(0) : '0';
    output('affordability')!.textContent = result.affordability;
    output('confidenceLabel')!.textContent = result.city.confidence.label;
    output('lastVerifiedAt')!.textContent = result.city.confidence.lastVerifiedAt;
    output('monthlyRange')!.textContent = `${formatCurrency(result.city.citywideMonthlyRange.min, currency)} - ${formatCurrency(
      result.city.citywideMonthlyRange.max,
      currency,
    )}`;
    output('rateDate')!.textContent = result.conversion.applied
      ? `Conversion rate date: ${result.conversion.rateDate} (${result.conversion.sourceName})`
      : 'Viewed in the city currency.';
    output('sourceTypes')!.textContent = humanizeSourceTypes(result.city.confidence.sourceTypes);
    output('missingItems')!.textContent = result.city.missingItems.length > 0 ? result.city.missingItems.join(', ') : 'None in current seed';

    breakdownTargets.housing!.textContent = formatCurrency(result.breakdown.housing, currency);
    breakdownTargets.food!.textContent = formatCurrency(result.breakdown.food, currency);
    breakdownTargets.transport!.textContent = formatCurrency(result.breakdown.transport, currency);
    breakdownTargets.utilities!.textContent = formatCurrency(result.breakdown.utilities, currency);
    breakdownTargets.healthcare!.textContent = formatCurrency(result.breakdown.healthcare, currency);
    breakdownTargets.leisure!.textContent = formatCurrency(result.breakdown.leisure, currency);

    const warnings: string[] = [];
    if (adults < 1) warnings.push('Adults were reset to at least 1.');
    if (monthlyIncome <= 0) warnings.push('Add monthly income to see savings and income-spent guidance.');
    if (children > 4) warnings.push('Large households are illustrative only in this MVP.');

    if (statusMessage) {
      statusMessage.textContent =
        warnings[0] ??
        `${result.city.confidence.label}. Review methodology and source details before treating this estimate as factual guidance.`;
    }

    if (srSummary) {
      srSummary.textContent = `${result.city.name}: monthly cost ${formatCurrency(
        result.monthlyCost,
        currency,
      )}, recommended salary ${formatCurrency(result.recommendedSalary, currency)}, affordability ${result.affordability}, confidence ${result.city.confidence.label}.`;
    }
  };

  root.querySelectorAll<HTMLInputElement>('[data-field]').forEach((field) => field.addEventListener('input', update));
  root.querySelectorAll<HTMLSelectElement>('select[data-field]').forEach((field) => field.addEventListener('change', update));

  const preferredCurrencyValue = window.localStorage.getItem('preferredCurrency');
  if (preferredCurrencyValue && readField('currency')) {
    readField('currency')!.value = preferredCurrencyValue;
  }

  window.addEventListener('preferred-currency-change', (event) => {
    const nextCurrency = (event as CustomEvent<string>).detail;
    if (readField('currency')) {
      readField('currency')!.value = nextCurrency;
      update();
    }
  });

  update();
});
