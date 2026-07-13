import {
  costOfLivingDataset,
  deriveHouseholdSummary,
  deriveLifestyleSummary,
  getPublicCitySnapshots,
  featuredComparisons as datasetFeaturedComparisons,
  comparisonPublicationSummaries,
} from './catalog';
import type { CitySnapshot, ObservationRange } from './catalog';
import type { CurrencyCode, ExpenseItemId, HouseholdProfile, LifestyleProfile } from './schema';

export type { CurrencyCode } from './schema';

export type CityCategoryRow = {
  label: string;
  amount: number;
  unit: string;
  range: {
    min: number | null;
    max: number | null;
  };
  verificationStatus: ObservationRange['verificationStatus'];
};

export type CityData = CitySnapshot & {
  monthlyCosts: {
    student: number;
    single: number;
    couple: number;
    family: number;
  };
  lifestyleRanges: {
    budget: number;
    moderate: number;
    comfortable: number;
  };
  salary: {
    averageNet: number;
    recommended: number;
    potentialSavings: number;
  };
  detailTables: {
    rent: CityCategoryRow[];
    food: CityCategoryRow[];
    transport: CityCategoryRow[];
    utilities: CityCategoryRow[];
    healthcare: CityCategoryRow[];
  };
  citywideMonthlyRange: {
    min: number;
    max: number;
  };
};

const rowDefinitions: Record<string, Array<{ itemId: ExpenseItemId; label: string }>> = {
  rent: [
    { itemId: 'rent_one_bedroom_center', label: '1 bedroom, city centre' },
    { itemId: 'rent_one_bedroom_outside', label: '1 bedroom, outside centre' },
    { itemId: 'rent_two_bedroom_center', label: '2 bedroom, city centre' },
    { itemId: 'rent_two_bedroom_outside', label: '2 bedroom, outside centre' },
    { itemId: 'rent_shared_housing', label: 'Shared accommodation' },
  ],
  food: [
    { itemId: 'groceries_monthly_single', label: 'Groceries for one' },
    { itemId: 'meal_casual_restaurant', label: 'Meal at casual restaurant' },
    { itemId: 'cappuccino', label: 'Cappuccino' },
    { itemId: 'milk_litre', label: 'Milk' },
    { itemId: 'eggs_dozen', label: 'Eggs' },
  ],
  transport: [
    { itemId: 'transport_monthly_pass', label: 'Monthly transit pass or equivalent' },
    { itemId: 'ride_hailing_trip', label: 'Ride-hailing average trip' },
    { itemId: 'fuel_litre', label: 'Fuel' },
  ],
  utilities: [
    { itemId: 'utilities_home_basic', label: 'Electricity and water' },
    { itemId: 'broadband_monthly', label: 'Broadband' },
    { itemId: 'mobile_plan_monthly', label: 'Mobile plan' },
  ],
  healthcare: [
    { itemId: 'healthcare_primary_visit', label: 'Primary care consultation' },
    { itemId: 'healthcare_insurance_topup', label: 'Health insurance top-up' },
  ],
};

function unitFor(itemId: ExpenseItemId) {
  return costOfLivingDataset.items.find((item) => item.id === itemId)?.unit ?? 'per month';
}

function rowsFor(city: CitySnapshot, group: keyof typeof rowDefinitions): CityCategoryRow[] {
  const rows: CityCategoryRow[] = [];

  for (const { itemId, label } of rowDefinitions[group]) {
    const range = city.observationRanges[itemId];
    if (!range || range.median == null) {
      continue;
    }

    rows.push({
      label,
      amount: range.median,
      unit: unitFor(itemId),
      range: {
        min: range.min,
        max: range.max,
      },
      verificationStatus: range.verificationStatus,
    });
  }

  return rows;
}

function buildCityData(city: CitySnapshot): CityData {
  const student = deriveHouseholdSummary(city, 'student');
  const single = deriveHouseholdSummary(city, 'single');
  const couple = deriveHouseholdSummary(city, 'couple');
  const family = deriveHouseholdSummary(city, 'family');
  const budget = deriveLifestyleSummary(city, 'budget');
  const moderate = deriveLifestyleSummary(city, 'moderate');
  const comfortable = deriveLifestyleSummary(city, 'comfortable');
  const averageNet = city.observationRanges.average_net_salary?.median ?? 0;
  const uncertaintyBand =
    city.confidence.label === 'High confidence'
      ? 0.04
      : city.confidence.label === 'Moderate confidence'
        ? 0.07
        : city.confidence.label === 'Limited confidence'
          ? 0.1
          : 0.14;

  return {
    ...city,
    monthlyCosts: {
      student: Math.round(student.monthlyCost),
      single: Math.round(single.monthlyCost),
      couple: Math.round(couple.monthlyCost),
      family: Math.round(family.monthlyCost),
    },
    lifestyleRanges: {
      budget: Math.round(budget.monthlyCost),
      moderate: Math.round(moderate.monthlyCost),
      comfortable: Math.round(comfortable.monthlyCost),
    },
    salary: {
      averageNet,
      recommended: Math.round(single.recommendedSalary),
      potentialSavings: Math.round(averageNet - single.monthlyCost),
    },
    detailTables: {
      rent: rowsFor(city, 'rent'),
      food: rowsFor(city, 'food'),
      transport: rowsFor(city, 'transport'),
      utilities: rowsFor(city, 'utilities'),
      healthcare: rowsFor(city, 'healthcare'),
    },
    citywideMonthlyRange: {
      min: Math.round(single.monthlyCost * (1 - uncertaintyBand)),
      max: Math.round(single.monthlyCost * (1 + uncertaintyBand)),
    },
  };
}

export const cities: CityData[] = getPublicCitySnapshots().map(buildCityData);

export function getCityBySlug(slug: string) {
  return cities.find((city) => city.slug === slug);
}

export const currencies: Record<
  CurrencyCode,
  { symbol: string; label: string }
> = {
  EUR: { symbol: '\u20AC', label: 'Euro' },
  INR: { symbol: 'Rs', label: 'Indian Rupee' },
  GBP: { symbol: '\u00A3', label: 'British Pound' },
  USD: { symbol: '$', label: 'US Dollar' },
};

export const calculatorCurrencies: CurrencyCode[] = ['INR', 'GBP', 'USD'];

export const featuredCitySlugs = cities.map((city) => city.slug);

export const featuredComparisons = datasetFeaturedComparisons.filter((comparison) =>
  comparisonPublicationSummaries.some((entry) => entry.slug === comparison.slug && entry.indexable),
);

export const previewComparisons = datasetFeaturedComparisons.filter((comparison) =>
  comparisonPublicationSummaries.some((entry) => entry.slug === comparison.slug && entry.state === 'interactive-preview'),
);

export const householdProfiles: HouseholdProfile[] = costOfLivingDataset.householdProfiles;
export const lifestyleProfiles: LifestyleProfile[] = costOfLivingDataset.lifestyleProfiles;
