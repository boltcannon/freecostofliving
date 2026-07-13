import { calculateBudgetFromBase, type FormulaReadyCity } from '../lib/cost-formulas';
import { loadPublishedDataset } from './published-dataset';
import { evaluateAllCityPublications, evaluateComparisonPublications } from './publication';
import { summarizeCityDataQuality } from './quality';
import { validateCostOfLivingDataset } from './validation';
import type {
  City,
  CityEditorialContent,
  CityPublication,
  ComparisonPublication,
  CurrencyCode,
  ExpenseItemId,
  FeaturedComparison,
  PriceObservation,
  SourceType,
} from './schema';

export const costOfLivingDataset = validateCostOfLivingDataset(loadPublishedDataset());
const cityPublications = evaluateAllCityPublications(costOfLivingDataset);
const comparisonPublications = evaluateComparisonPublications(costOfLivingDataset, cityPublications);

export type ObservationRange = {
  min: number | null;
  median: number | null;
  max: number | null;
  currency: CurrencyCode;
  verificationStatus: PriceObservation['verificationStatus'];
  confidenceScore: number;
  sourceType: SourceType;
  lastVerifiedAt: string;
  notes: string;
};

export type ConfidenceSummary = {
  score: number;
  label: 'High confidence' | 'Moderate confidence' | 'Limited confidence' | 'Illustrative estimate';
  lastVerifiedAt: string;
  sourceTypes: SourceType[];
  estimatedItemCount: number;
  verifiedItemCount: number;
  unavailableItemCount: number;
  coveragePercent: number;
};

export type CitySnapshot = FormulaReadyCity & {
  slug: string;
  name: string;
  country: string;
  stateOrRegion: string;
  population: string;
  intro: string;
  updatedAt: string;
  sourceNote: string;
  contributorNote: string;
  methodologyNote: string;
  tags: string[];
  faq: Array<{ question: string; answer: string }>;
  comparisonTargets: string[];
  observationRanges: Record<ExpenseItemId, ObservationRange | undefined>;
  sourcesSummary: Array<{ label: string; href: string; type: SourceType }>;
  citations: Array<{
    itemId: ExpenseItemId;
    itemLabel: string;
    categoryLabel: string;
    unit: string;
    medianValue: number | null;
    sourceName: string;
    sourcePublisher: string;
    sourceUrl: string;
    sourceType: SourceType;
    observedAt: string;
    lastVerifiedAt: string;
    verificationStatus: PriceObservation['verificationStatus'];
    attributionRequired: boolean;
    licence: string | null;
    notes: string;
  }>;
  missingItems: string[];
  confidence: ConfidenceSummary;
  publication: CityPublication;
  categoryPublication: CityPublication['categorySummaries'];
  assumptionsUsed: Array<{
    id: string;
    name: string;
    value: number;
    unit: string;
    description: string;
    version: string;
  }>;
  groceryBaskets: typeof costOfLivingDataset.groceryBaskets;
  utilityProfiles: typeof costOfLivingDataset.utilityProfiles;
  editorialEvidence: typeof costOfLivingDataset.editorialEvidence;
  rentEvidenceReferences: typeof costOfLivingDataset.rentEvidenceReferences;
  rentEvidenceBatches: typeof costOfLivingDataset.rentEvidenceBatches;
  rentSegmentSummaries: typeof costOfLivingDataset.rentSegmentSummaries;
  rentCityModels: typeof costOfLivingDataset.rentCityModels;
};

type SourceSummaryEntry = { label: string; href: string; type: SourceType };

function getContentByCityId(cityId: string) {
  return costOfLivingDataset.cityContent.find((entry) => entry.cityId === cityId);
}

function getRegionName(regionId: string) {
  return costOfLivingDataset.regions.find((region) => region.id === regionId)?.name ?? regionId;
}

function getCountryName(countryId: string) {
  return costOfLivingDataset.countries.find((country) => country.id === countryId)?.name ?? countryId;
}

function getSourceById(sourceId: string) {
  return costOfLivingDataset.sources.find((source) => source.id === sourceId);
}

export function getObservationsForCity(cityId: string) {
  return costOfLivingDataset.observations.filter((observation) => observation.cityId === cityId);
}

function sourcePriority(observation: PriceObservation) {
  if (observation.verificationStatus === 'verified') return 5;
  if (observation.sourceType === 'government_dataset') return 4;
  if (observation.sourceType === 'official_pricing') return 3.5;
  if (observation.verificationStatus === 'estimated') return 2.5;
  if (observation.verificationStatus === 'illustrative') return 1;
  if (observation.verificationStatus === 'unavailable') return 0;
  return 2;
}

function byBestObservation(a: PriceObservation, b: PriceObservation) {
  const priorityDifference = sourcePriority(b) - sourcePriority(a);
  if (priorityDifference !== 0) return priorityDifference;
  return new Date(b.lastVerifiedAt).getTime() - new Date(a.lastVerifiedAt).getTime();
}

export function getBestObservation(cityId: string, itemId: ExpenseItemId) {
  return getObservationsForCity(cityId)
    .filter((observation) => observation.itemId === itemId)
    .sort(byBestObservation)[0];
}

function requireMedian(cityId: string, itemId: ExpenseItemId) {
  const observation = getBestObservation(cityId, itemId);
  if (!observation || observation.medianValue == null) {
    throw new Error(`Missing usable observation for ${cityId}:${itemId}`);
  }
  return observation.medianValue;
}

function rangeForObservation(observation: PriceObservation | undefined): ObservationRange | undefined {
  if (!observation) return undefined;
  return {
    min: observation.minValue,
    median: observation.medianValue,
    max: observation.maxValue,
    currency: observation.currency,
    verificationStatus: observation.verificationStatus,
    confidenceScore: observation.confidenceScore,
    sourceType: observation.sourceType,
    lastVerifiedAt: observation.lastVerifiedAt,
    notes: observation.notes,
  };
}

function buildSourcesSummary(observations: PriceObservation[]): SourceSummaryEntry[] {
  const seen = new Set<string>();
  const summary: SourceSummaryEntry[] = [];

  for (const observation of observations.sort(byBestObservation)) {
    const key = `${observation.sourceName}::${observation.sourceUrl}`;
    if (seen.has(key)) continue;
    seen.add(key);
    summary.push({
      label: observation.sourceName,
      href: observation.sourceUrl,
      type: observation.sourceType,
    });
  }

  return summary.slice(0, 5);
}

function buildCitations(cityId: string) {
  return costOfLivingDataset.items
    .map((item) => {
      const observation = getBestObservation(cityId, item.id);
      if (!observation) return null;
      const source = getSourceById(observation.sourceId);
      const category = costOfLivingDataset.categories.find((entry) => entry.id === item.categoryId);

      return {
        itemId: item.id,
        itemLabel: item.label,
        categoryLabel: category?.label ?? item.categoryId,
        unit: item.unit,
        medianValue: observation.medianValue,
        sourceName: observation.sourceName,
        sourcePublisher: source?.publisher ?? 'Unknown publisher',
        sourceUrl: observation.sourceUrl,
        sourceType: observation.sourceType,
        observedAt: observation.observedAt,
        lastVerifiedAt: observation.lastVerifiedAt,
        verificationStatus: observation.verificationStatus,
        attributionRequired: source?.attributionRequired ?? false,
        licence: source?.licence ?? null,
        notes: observation.notes,
      };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);
}

function buildAssumptionsUsed(cityId: string) {
  const assumptionIds = [...new Set(getObservationsForCity(cityId).flatMap((observation) => observation.assumptionIds ?? []))];

  return assumptionIds
    .map((assumptionId) => costOfLivingDataset.assumptions.find((entry) => entry.id === assumptionId))
    .filter((entry): entry is NonNullable<typeof entry> => entry != null)
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      value: entry.value,
      unit: entry.unit,
      description: entry.description,
      version: entry.version,
    }));
}

function buildGroceryBaskets(cityId: string) {
  return costOfLivingDataset.groceryBaskets.filter((entry) => entry.cityId === cityId);
}

function buildUtilityProfiles(cityId: string) {
  return costOfLivingDataset.utilityProfiles.filter((entry) => entry.cityId === cityId);
}

function buildEditorialEvidence(cityId: string) {
  return costOfLivingDataset.editorialEvidence.filter((entry) => entry.cityId === cityId);
}

function buildRentEvidenceReferences(cityId: string) {
  return costOfLivingDataset.rentEvidenceReferences.filter((entry) => entry.cityId === cityId);
}

function buildRentEvidenceBatches(cityId: string) {
  return costOfLivingDataset.rentEvidenceBatches.filter((entry) => entry.cityId === cityId);
}

function buildRentSegmentSummaries(cityId: string) {
  return costOfLivingDataset.rentSegmentSummaries.filter((entry) => entry.cityId === cityId);
}

function buildRentCityModels(cityId: string) {
  return costOfLivingDataset.rentCityModels.filter((entry) => entry.cityId === cityId);
}

function buildConfidenceSummary(observations: PriceObservation[]) {
  const expectedObservationCount = costOfLivingDataset.items.length;
  const quality = summarizeCityDataQuality(observations, expectedObservationCount);
  const lastVerifiedAt = observations
    .map((observation) => observation.lastVerifiedAt)
    .sort((left, right) => new Date(right).getTime() - new Date(left).getTime())[0];
  const sourceTypes = [...new Set(observations.map((observation) => observation.sourceType))];
  const estimatedItemCount = observations.filter((observation) => observation.verificationStatus === 'estimated').length;
  const verifiedItemCount = observations.filter((observation) => ['verified', 'approved'].includes(observation.verificationStatus)).length;
  const unavailableItemCount = observations.filter((observation) => observation.verificationStatus === 'unavailable').length;
  const coveragePercent = Math.round((observations.length / expectedObservationCount) * 100);

  return {
    score: quality.score,
    label: quality.label,
    lastVerifiedAt,
    sourceTypes,
    estimatedItemCount,
    verifiedItemCount,
    unavailableItemCount,
    coveragePercent,
  };
}

function buildFormulaReadyCity(city: City): FormulaReadyCity {
  const fallbackCurrency =
    costOfLivingDataset.countries.find((country) => country.id === city.countryId)?.defaultCurrency ?? 'INR';

  return {
    slug: city.slug,
    name: city.name,
    currency: (getBestObservation(city.id, 'rent_one_bedroom_center')?.currency ?? fallbackCurrency) as FormulaReadyCity['currency'],
    rent: {
      oneBedroomCenter: requireMedian(city.id, 'rent_one_bedroom_center'),
      oneBedroomOutside: requireMedian(city.id, 'rent_one_bedroom_outside'),
      twoBedroomCenter: requireMedian(city.id, 'rent_two_bedroom_center'),
      twoBedroomOutside: requireMedian(city.id, 'rent_two_bedroom_outside'),
      threeBedroomCenter: requireMedian(city.id, 'rent_three_bedroom_center'),
      threeBedroomOutside: requireMedian(city.id, 'rent_three_bedroom_outside'),
      sharedHousing: requireMedian(city.id, 'rent_shared_housing'),
    },
    budgetEssentials: {
      groceries: requireMedian(city.id, 'groceries_monthly_single'),
      transport: requireMedian(city.id, 'transport_monthly_pass'),
      utilities: requireMedian(city.id, 'utilities_home_basic') + requireMedian(city.id, 'broadband_monthly') + requireMedian(city.id, 'mobile_plan_monthly'),
      healthcare: requireMedian(city.id, 'healthcare_insurance_topup'),
      leisure: requireMedian(city.id, 'leisure_monthly_single'),
    },
  };
}

function buildObservationMap(cityId: string) {
  const entries = costOfLivingDataset.items.map((item) => [item.id, rangeForObservation(getBestObservation(cityId, item.id))]);
  return Object.fromEntries(entries) as Record<ExpenseItemId, ObservationRange | undefined>;
}

function buildMissingItems(cityId: string) {
  return costOfLivingDataset.items
    .filter((item) => {
      const observation = getBestObservation(cityId, item.id);
      return !observation || observation.medianValue == null || observation.verificationStatus === 'unavailable';
    })
    .map((item) => item.label);
}

function buildCitySnapshot(city: City, content: CityEditorialContent): CitySnapshot {
  const formulaCity = buildFormulaReadyCity(city);
  const observations = getObservationsForCity(city.id);
  const publication = cityPublications.find((entry) => entry.cityId === city.id);

  if (!publication) {
    throw new Error(`Missing publication evaluation for ${city.id}`);
  }

  return {
    ...formulaCity,
    country: getCountryName(city.countryId),
    stateOrRegion: getRegionName(city.regionId),
    population: city.populationDisplay,
    intro: content.intro,
    updatedAt: costOfLivingDataset.generatedAt,
    sourceNote:
      observations.some((observation) => observation.verificationStatus === 'verified')
        ? 'This page mixes verified public anchors with editorial estimates. Review the confidence label and source details before treating any figure as factual.'
        : 'This page is still largely estimate-driven. Source metadata is present, but many values remain editorial or illustrative.',
    contributorNote: content.contributorNote,
    methodologyNote: content.methodologyNote,
    tags: content.tags,
    faq: content.faq,
    comparisonTargets: content.comparisonTargetSlugs,
    observationRanges: buildObservationMap(city.id),
    sourcesSummary: buildSourcesSummary(observations),
    citations: buildCitations(city.id),
    missingItems: buildMissingItems(city.id),
    confidence: buildConfidenceSummary(observations),
    publication,
    categoryPublication: publication.categorySummaries,
    assumptionsUsed: buildAssumptionsUsed(city.id),
    groceryBaskets: buildGroceryBaskets(city.id),
    utilityProfiles: buildUtilityProfiles(city.id),
    editorialEvidence: buildEditorialEvidence(city.id),
    rentEvidenceReferences: buildRentEvidenceReferences(city.id),
    rentEvidenceBatches: buildRentEvidenceBatches(city.id),
    rentSegmentSummaries: buildRentSegmentSummaries(city.id),
    rentCityModels: buildRentCityModels(city.id),
  };
}

export const featuredComparisons: FeaturedComparison[] = costOfLivingDataset.featuredComparisons;
export const comparisonPublicationSummaries: ComparisonPublication[] = comparisonPublications;

export const citySnapshots: CitySnapshot[] = costOfLivingDataset.cities
  .filter((city) => city.supported)
  .map((city) => {
    const content = getContentByCityId(city.id);
    if (!content) {
      throw new Error(`Missing city content for ${city.id}`);
    }
    return buildCitySnapshot(city, content);
  });

export function getCitySnapshotBySlug(slug: string) {
  return citySnapshots.find((city) => city.slug === slug);
}

export function getPublicCitySnapshots() {
  return citySnapshots.filter((city) => city.publication.publicPage);
}

export function getIndexableCitySnapshots() {
  return citySnapshots.filter((city) => city.publication.indexable);
}

export function deriveHouseholdSummary(city: CitySnapshot, householdType: 'student' | 'single' | 'couple' | 'family') {
  const inputMap = {
    student: { adults: 1, children: 0, housingPreference: 'shared' as const, monthlyIncome: 0 },
    single: { adults: 1, children: 0, housingPreference: 'outside' as const, monthlyIncome: 0 },
    couple: { adults: 2, children: 0, housingPreference: 'outside' as const, monthlyIncome: 0 },
    family: { adults: 2, children: 2, housingPreference: 'outside' as const, monthlyIncome: 0 },
  };

  const profile = inputMap[householdType];
  return calculateBudgetFromBase(city, {
    householdType,
    adults: profile.adults,
    children: profile.children,
    housingPreference: profile.housingPreference,
    lifestyleLevel: 'moderate',
    eatingOutFrequency: 'weekly',
    transportPreference: 'public',
    monthlyIncome: profile.monthlyIncome,
  });
}

export function deriveLifestyleSummary(city: CitySnapshot, lifestyleLevel: 'budget' | 'moderate' | 'comfortable') {
  return calculateBudgetFromBase(city, {
    householdType: 'single',
    adults: 1,
    children: 0,
    housingPreference: 'outside',
    lifestyleLevel,
    eatingOutFrequency: 'weekly',
    transportPreference: 'public',
    monthlyIncome: 0,
  });
}
