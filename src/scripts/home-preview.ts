import { estimateBudget, formatCurrency } from '../lib/costs';
import type { CurrencyCode } from '../data/cities';

document.querySelectorAll<HTMLElement>('[data-home-preview]').forEach((root) => {
  const read = (field: string) => root.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-preview-field="${field}"]`);
  const output = (field: string) => root.querySelector<HTMLElement>(`[data-preview-output="${field}"]`);
  const cityLink = root.querySelector<HTMLAnchorElement>('[data-preview-link]');
  const note = root.querySelector<HTMLElement>('[data-preview-note]');

  const update = () => {
    const citySlug = read('citySlug')?.value ?? 'mumbai';
    const householdType = (read('householdType')?.value ?? 'single') as
      | 'student'
      | 'single'
      | 'couple'
      | 'family';
    const lifestyleLevel = (read('lifestyleLevel')?.value ?? 'moderate') as
      | 'budget'
      | 'moderate'
      | 'comfortable';
    const monthlyIncome = Math.max(0, Number(read('monthlyIncome')?.value ?? 0) || 0);
    const preferredCurrency = (window.localStorage.getItem('preferredCurrency') ?? 'INR') as CurrencyCode;

    const adults = householdType === 'family' ? 2 : householdType === 'couple' ? 2 : 1;
    const children = householdType === 'family' ? 2 : 0;
    const housingPreference = householdType === 'student' ? 'shared' : 'outside';

    const result = estimateBudget({
      citySlug,
      currency: preferredCurrency,
      householdType,
      adults,
      children,
      housingPreference,
      lifestyleLevel,
      eatingOutFrequency: 'weekly',
      transportPreference: 'public',
      monthlyIncome,
    });

    output('monthlyCost')!.textContent = formatCurrency(result.monthlyCost, preferredCurrency);
    output('recommendedSalary')!.textContent = formatCurrency(result.recommendedSalary, preferredCurrency);
    output('affordability')!.textContent = result.affordability;

    if (cityLink) {
      cityLink.href = `/cost-of-living/${result.city.slug}`;
    }

    if (note) {
      note.textContent =
        'Illustrative estimate using structured mock data. Source verification and live update pipelines are still pending.';
    }
  };

  root.querySelectorAll<HTMLInputElement>('[data-preview-field]').forEach((field) => field.addEventListener('input', update));
  root.querySelectorAll<HTMLSelectElement>('select[data-preview-field]').forEach((field) => field.addEventListener('change', update));
  window.addEventListener('preferred-currency-change', update);
  update();
});
