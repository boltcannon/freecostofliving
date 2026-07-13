import type { CurrencyCode } from '../data/schema';

export type RentModel = {
  oneBedroomCenter: number;
  oneBedroomOutside: number;
  twoBedroomCenter: number;
  twoBedroomOutside: number;
  threeBedroomCenter: number;
  threeBedroomOutside: number;
  sharedHousing: number;
};

export type EssentialsModel = {
  groceries: number;
  transport: number;
  utilities: number;
  healthcare: number;
  leisure: number;
};

export type FormulaReadyCity = {
  slug: string;
  name: string;
  currency: Exclude<CurrencyCode, 'EUR'>;
  rent: RentModel;
  budgetEssentials: EssentialsModel;
};

export type FormulaInput = {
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

export function getHouseholdMultiplier(householdType: FormulaInput['householdType']) {
  if (householdType === 'student') return 0.72;
  if (householdType === 'couple') return 1.55;
  if (householdType === 'family') return 2.35;
  return 1;
}

export function getLifestyleMultiplier(lifestyleLevel: FormulaInput['lifestyleLevel']) {
  if (lifestyleLevel === 'budget') return 0.88;
  if (lifestyleLevel === 'comfortable') return 1.24;
  return 1;
}

export function getEatingOutMultiplier(eatingOutFrequency: FormulaInput['eatingOutFrequency']) {
  if (eatingOutFrequency === 'rarely') return 0.82;
  if (eatingOutFrequency === 'frequently') return 1.2;
  return 1;
}

export function getTransportMultiplier(transportPreference: FormulaInput['transportPreference']) {
  if (transportPreference === 'public') return 0.9;
  if (transportPreference === 'car') return 1.55;
  return 1;
}

function getBedroomTier(adults: number, children: number, bedroomRequirement: FormulaInput['bedroomRequirement'] = 'auto') {
  if (bedroomRequirement && bedroomRequirement !== 'auto') {
    if (bedroomRequirement === 'studio' || bedroomRequirement === '1') return 'one';
    if (bedroomRequirement === '2') return 'two';
    return 'three';
  }

  if (children >= 2 || adults >= 3) return 'three';
  if (children >= 1 || adults === 2) return 'two';
  return 'one';
}

function getFurnishingMultiplier(furnishingPreference: FormulaInput['furnishingPreference'] = 'unfurnished') {
  if (furnishingPreference === 'furnished') return 1.12;
  if (furnishingPreference === 'either') return 1.04;
  return 1;
}

export function getHousingCost(
  city: FormulaReadyCity,
  adults: number,
  children: number,
  preference: FormulaInput['housingPreference'],
  bedroomRequirement: FormulaInput['bedroomRequirement'] = 'auto',
  furnishingPreference: FormulaInput['furnishingPreference'] = 'unfurnished',
  locationPreference: FormulaInput['locationPreference'] = 'moderate',
) {
  if (preference === 'shared') {
    // Shared housing scales gently with extra adults instead of jumping to a full private-home tier.
    return city.rent.sharedHousing * Math.max(1, adults - 0.2);
  }

  const bedroomTier = getBedroomTier(adults, children, bedroomRequirement);
  const centreBase =
    bedroomTier === 'three'
      ? city.rent.threeBedroomCenter
      : bedroomTier === 'two'
        ? city.rent.twoBedroomCenter
        : city.rent.oneBedroomCenter;
  const outsideBase =
    bedroomTier === 'three'
      ? city.rent.threeBedroomOutside
      : bedroomTier === 'two'
        ? city.rent.twoBedroomOutside
        : city.rent.oneBedroomOutside;

  // This keeps the calculator honest: location preference maps to broad tiers,
  // not exact neighbourhood claims, until approved rent evidence is available.
  const baseHousing =
    preference === 'centre' || locationPreference === 'comfortable'
      ? centreBase
      : preference === 'outside' && locationPreference === 'budget'
        ? outsideBase
        : outsideBase * 0.65 + centreBase * 0.35;

  return baseHousing * getFurnishingMultiplier(furnishingPreference);
}

export function getAffordabilityLabel(monthlyIncome: number, incomeSpent: number) {
  if (monthlyIncome <= 0) return 'Add income';
  if (incomeSpent <= 70) return 'Comfortable';
  if (incomeSpent <= 90) return 'Tight';
  return 'Stretched';
}

export function calculateBudgetFromBase(city: FormulaReadyCity, input: FormulaInput) {
  const householdMultiplier = getHouseholdMultiplier(input.householdType);
  const lifestyleMultiplier = getLifestyleMultiplier(input.lifestyleLevel);
  const eatingOutMultiplier = getEatingOutMultiplier(input.eatingOutFrequency);
  const transportMultiplier = getTransportMultiplier(input.transportPreference);

  // Housing is derived from household size plus bedroom, furnishing, and location preferences.
  const housing = getHousingCost(
    city,
    input.adults,
    input.children,
    input.housingPreference,
    input.bedroomRequirement,
    input.furnishingPreference,
    input.locationPreference,
  );
  const food =
    city.budgetEssentials.groceries *
    Math.max(0.8, householdMultiplier) *
    lifestyleMultiplier *
    eatingOutMultiplier;
  const transport =
    city.budgetEssentials.transport *
    Math.max(1, input.adults * 0.8) *
    transportMultiplier;
  const utilities =
    city.budgetEssentials.utilities * (0.85 + input.adults * 0.2 + input.children * 0.14);
  const healthcare =
    city.budgetEssentials.healthcare * (0.9 + input.adults * 0.22 + input.children * 0.16);
  const leisure =
    city.budgetEssentials.leisure *
    Math.max(0.8, householdMultiplier * 0.9) *
    lifestyleMultiplier;

  const monthlyCost = housing + food + transport + utilities + healthcare + leisure;
  const annualCost = monthlyCost * 12;
  // Recommended salary keeps a modest buffer above raw monthly cost instead of assuming zero savings headroom.
  const recommendedSalary = monthlyCost * 1.28;
  const monthlySavings = input.monthlyIncome - monthlyCost;
  const incomeSpent = input.monthlyIncome > 0 ? (monthlyCost / input.monthlyIncome) * 100 : 0;

  return {
    monthlyCost,
    annualCost,
    recommendedSalary,
    monthlySavings,
    incomeSpent,
    affordability: getAffordabilityLabel(input.monthlyIncome, incomeSpent),
    breakdown: {
      housing,
      food,
      transport,
      utilities,
      healthcare,
      leisure,
    },
  };
}
