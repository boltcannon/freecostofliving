export const currencyCodes = ['EUR', 'INR', 'GBP', 'USD'] as const;
export type CurrencyCode = (typeof currencyCodes)[number];

export const sourceTypes = [
  'government_dataset',
  'public_dataset',
  'official_pricing',
  'editorial_estimate',
  'user_submitted',
  'derived_calculation',
  'illustrative_fallback',
] as const;
export type SourceType = (typeof sourceTypes)[number];

export const verificationStatuses = [
  'verified',
  'approved',
  'estimated',
  'illustrative',
  'derived',
  'user_submitted',
  'unavailable',
] as const;
export type VerificationStatus = (typeof verificationStatuses)[number];

export const sourceVerificationStatuses = [
  'verified',
  'unverified',
  'editorial',
  'illustrative',
  'placeholder',
] as const;
export type SourceVerificationStatus = (typeof sourceVerificationStatuses)[number];

export const updateFrequencies = [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'annual',
  'ad_hoc',
  'manual',
] as const;
export type UpdateFrequency = (typeof updateFrequencies)[number];

export const geographyCoverageTypes = ['country', 'region', 'city', 'neighbourhood'] as const;
export type GeographyCoverageType = (typeof geographyCoverageTypes)[number];

export const rentPropertyTypes = ['apartment', 'independent_house', 'studio', 'room'] as const;
export type RentPropertyType = (typeof rentPropertyTypes)[number];

export const rentBedroomCounts = ['studio', '1', '2', '3', 'shared_room'] as const;
export type RentBedroomCount = (typeof rentBedroomCounts)[number];

export const occupancyTypes = ['private', 'shared'] as const;
export type OccupancyType = (typeof occupancyTypes)[number];

export const furnishingStatuses = ['unfurnished', 'semi_furnished', 'furnished', 'unknown'] as const;
export type FurnishingStatus = (typeof furnishingStatuses)[number];

export const rentEvidenceTypes = [
  'government_report',
  'institutional_study',
  'manual_listing_review',
  'landlord_quote',
  'broker_quote',
  'tenant_quote',
  'field_survey',
  'user_submission',
  'editorial_legacy',
] as const;
export type RentEvidenceType = (typeof rentEvidenceTypes)[number];

export const rentReviewStatuses = ['draft', 'review-required', 'reviewed', 'approved', 'rejected'] as const;
export type RentReviewStatus = (typeof rentReviewStatuses)[number];

export const rentGeographicPrecisions = ['citywide', 'zone', 'neighbourhood', 'micro_market'] as const;
export type RentGeographicPrecision = (typeof rentGeographicPrecisions)[number];

export const rentOutlierStatuses = ['none', 'flagged', 'confirmed', 'excluded'] as const;
export type RentOutlierStatus = (typeof rentOutlierStatuses)[number];

export const rentWeightingStrategies = ['population', 'rental_supply', 'editorial_balance'] as const;
export type RentWeightingStrategy = (typeof rentWeightingStrategies)[number];

export const expenseCategoryIds = [
  'rent',
  'groceries',
  'transport',
  'utilities',
  'healthcare',
  'dining',
  'education',
  'childcare',
  'fitness',
  'entertainment',
  'income',
  'demographics',
] as const;
export type ExpenseCategoryId = (typeof expenseCategoryIds)[number];

export const expenseItemIds = [
  'transport_single_trip_fare',
  'rent_shared_housing',
  'rent_one_bedroom_center',
  'rent_one_bedroom_outside',
  'rent_two_bedroom_center',
  'rent_two_bedroom_outside',
  'rent_three_bedroom_center',
  'rent_three_bedroom_outside',
  'groceries_monthly_single',
  'meal_casual_restaurant',
  'cappuccino',
  'milk_litre',
  'eggs_dozen',
  'transport_monthly_pass',
  'ride_hailing_trip',
  'fuel_litre',
  'utilities_home_basic',
  'broadband_monthly',
  'mobile_plan_monthly',
  'healthcare_primary_visit',
  'healthcare_insurance_topup',
  'education_private_preschool',
  'childcare_full_time',
  'fitness_gym_membership',
  'leisure_monthly_single',
  'average_net_salary',
  'population_estimate',
] as const;
export type ExpenseItemId = (typeof expenseItemIds)[number];

export const householdTypes = ['student', 'single', 'couple', 'family'] as const;
export type HouseholdType = (typeof householdTypes)[number];

export const lifestyleLevels = ['budget', 'moderate', 'comfortable'] as const;
export type LifestyleLevel = (typeof lifestyleLevels)[number];

export const ingestionRunStatuses = [
  'fetched',
  'transformed',
  'validated',
  'approved',
  'failed',
] as const;
export type IngestionRunStatus = (typeof ingestionRunStatuses)[number];

export const publicationStates = [
  'draft',
  'limited-preview',
  'indexable',
  'authoritative-review-required',
  'stale',
  'blocked',
] as const;
export type PublicationState = (typeof publicationStates)[number];

export const comparisonPublicationStates = ['interactive-preview', 'indexable', 'blocked'] as const;
export type ComparisonPublicationState = (typeof comparisonPublicationStates)[number];

export const publicationCategoryKeys = [
  'rent',
  'utilities',
  'groceries',
  'transport',
  'internetMobile',
  'dining',
  'healthcare',
  'income',
] as const;
export type PublicationCategoryKey = (typeof publicationCategoryKeys)[number];

export type Country = {
  id: string;
  slug: string;
  name: string;
  isoCode: string;
  defaultCurrency: CurrencyCode;
};

export type Region = {
  id: string;
  countryId: string;
  slug: string;
  name: string;
  kind: 'state' | 'province' | 'territory' | 'metro_region' | 'federal_district';
};

export type City = {
  id: string;
  countryId: string;
  regionId: string;
  slug: string;
  name: string;
  populationDisplay: string;
  supported: boolean;
};

export type Neighbourhood = {
  id: string;
  cityId: string;
  slug: string;
  name: string;
  kind: 'citywide' | 'city_center' | 'outside_center';
};

export type ExpenseCategory = {
  id: ExpenseCategoryId;
  label: string;
  description: string;
};

export type ExpenseItem = {
  id: ExpenseItemId;
  categoryId: ExpenseCategoryId;
  label: string;
  unit: string;
  optional: boolean;
};

export type GeographicCoverage = {
  type: GeographyCoverageType;
  ids: string[];
  label: string;
};

export type DataSource = {
  id: string;
  name: string;
  publisher: string;
  url: string;
  sourceType: SourceType;
  geographicCoverage: GeographicCoverage[];
  categories: ExpenseCategoryId[];
  licence: string | null;
  attributionRequired: boolean;
  termsUrl: string | null;
  retrievedAt: string | null;
  expectedUpdateFrequency: UpdateFrequency;
  reliabilityScore: number;
  verificationStatus: SourceVerificationStatus;
  parserId: string | null;
  notes: string;
  transformationNotes: string;
  inspectedAt: string | null;
};

export type EditorialAssumption = {
  id: string;
  name: string;
  description: string;
  value: number;
  unit: string;
  geography: 'global' | 'india' | 'united-kingdom' | 'united-states' | 'city';
  geographyIds: string[];
  householdProfiles: HouseholdType[];
  effectiveDate: string;
  sourceOrJustification: string;
  reviewStatus: 'approved' | 'review-required';
  version: string;
};

export type PriceObservation = {
  id: string;
  cityId: string;
  neighbourhoodId?: string;
  categoryId: ExpenseCategoryId;
  itemId: ExpenseItemId;
  sourceId: string;
  sourceType: SourceType;
  sourceName: string;
  sourceUrl: string;
  observedAt: string;
  lastVerifiedAt: string;
  recordUpdatedAt: string;
  sourceRetrievedAt: string | null;
  effectiveAt: string;
  supersededAt: string | null;
  approvalDate: string | null;
  datasetVersion: string | null;
  previousObservationId: string | null;
  ingestionRunId: string | null;
  sampleSize?: number | null;
  confidenceScore: number;
  minValue: number | null;
  maxValue: number | null;
  medianValue: number | null;
  currency: CurrencyCode;
  notes: string;
  verificationStatus: VerificationStatus;
  coverage: GeographyCoverageType;
  anomalyFlags?: string[];
  derivedFromObservationIds?: string[];
  assumptionIds?: string[];
  formulaId?: string | null;
};

export type ExchangeRateSnapshot = {
  id: string;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  baseCurrency: CurrencyCode;
  rateDate: string;
  retrievedAt: string;
  lastVerifiedAt: string;
  verificationStatus: VerificationStatus;
  ingestionRunId: string | null;
  contentHash: string;
  notes: string;
  rates: Partial<Record<CurrencyCode, number>>;
};

export type HouseholdProfile = {
  value: HouseholdType;
  label: string;
  adults: number;
  children: number;
  defaultHousingPreference: 'shared' | 'outside' | 'centre';
};

export type LifestyleProfile = {
  value: LifestyleLevel;
  label: string;
  description: string;
};

export type CostProfile = {
  householdType: HouseholdType;
  lifestyleLevel: LifestyleLevel;
  monthlyTotal: number;
  annualTotal: number;
  recommendedSalary: number;
};

export type CityEditorialContent = {
  cityId: string;
  intro: string;
  tags: string[];
  faq: Array<{ question: string; answer: string }>;
  contributorNote: string;
  methodologyNote: string;
  comparisonTargetSlugs: string[];
};

export type FeaturedComparison = {
  slug: string;
  from: string;
  to: string;
  title: string;
  summary: string;
};

export type PublicationCategoryThreshold = {
  key: PublicationCategoryKey;
  label: string;
  itemIds: ExpenseItemId[];
  maximumAgeDays: number;
  mandatoryForIndexable: boolean;
  minimumConfidenceScore?: number;
  allowIncompleteForIndexable?: boolean;
};

export type PublicationThresholds = {
  minimumCoreCategoryCoverage: number;
  minimumObservationCoverage: number;
  minimumConfidenceScore: number;
  maximumIllustrativeShare: number;
  maximumCoreAgeDaysForIndexable: number;
  maximumCoreAgeDaysForPreview: number;
  minimumVerifiedOrDerivedCoreCategoriesForIndexable: number;
  minimumVerifiedOrDerivedCoreCategoriesForReview: number;
  categoryThresholds: PublicationCategoryThreshold[];
  mandatoryCategoriesForIndexable: PublicationCategoryKey[];
  optionalCategoriesForIndexable: PublicationCategoryKey[];
  minimumMandatoryCategoryConfidence: number;
  categoryConfidenceFloors: Partial<Record<PublicationCategoryKey, number>>;
};

export type PublicationCategorySummary = {
  key: PublicationCategoryKey;
  label: string;
  itemIds: ExpenseItemId[];
  mandatoryForIndexable: boolean;
  allowIncompleteForIndexable: boolean;
  maximumAgeDays: number;
  minimumConfidenceScore: number;
  observationIds: string[];
  bestObservationIds: string[];
  freshnessDays: number | null;
  staleForPreview: boolean;
  staleForIndexable: boolean;
  confidenceScore: number;
  coverageScore: number;
  hasAllRequiredItems: boolean;
  qualifiesByVerification: boolean;
  qualifiesByDerivation: boolean;
  qualifiesForIndexable: boolean;
  missingItems: ExpenseItemId[];
  limitationNote: string | null;
};

export type CityPublication = {
  cityId: string;
  state: PublicationState;
  reason: string;
  confidenceScore: number;
  completenessScore: number;
  observationCoverage: number;
  illustrativeShare: number;
  freshestCoreDate: string | null;
  stalestCoreDate: string | null;
  verifiedOrDerivedCoreCategories: string[];
  missingCoreCategories: string[];
  missingCoreItems: string[];
  invalidSourceIds: string[];
  mandatoryCategoryFailures: string[];
  categorySummaries: PublicationCategorySummary[];
  indexable: boolean;
  publicPage: boolean;
  noindex: boolean;
};

export type ComparisonPublication = {
  slug: string;
  fromCityId: string;
  toCityId: string;
  state: ComparisonPublicationState;
  reason: string;
  indexable: boolean;
};

export type DerivationFormula = {
  id: string;
  name: string;
  expression: string;
  description: string;
  reproducible: boolean;
  version: string;
};

export type GroceryBasketItem = {
  itemId: string;
  label: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  unitPriceUnit: string;
  sourceId: string;
  effectiveDate: string;
  householdScalingRule: string;
  dietaryProfiles: Array<'vegetarian' | 'mixed'>;
};

export type GroceryBasket = {
  id: string;
  cityId: string;
  label: string;
  dietaryProfile: 'vegetarian' | 'mixed';
  version: string;
  sourceIds: string[];
  reviewedAt: string;
  notes: string;
  items: GroceryBasketItem[];
};

export type UtilityProfileComponent = {
  key: 'electricity' | 'water' | 'lpg' | 'internet' | 'mobile';
  label: string;
  usage: number;
  unit: string;
  sourceId: string;
  amount: number;
  notes: string;
};

export type UtilityProfile = {
  id: string;
  cityId: string;
  householdProfile: HouseholdType | 'single' | 'couple' | 'family';
  label: string;
  version: string;
  reviewedAt: string;
  notes: string;
  components: UtilityProfileComponent[];
};

export type EditorialEvidence = {
  id: string;
  cityId: string;
  categoryId: ExpenseCategoryId;
  title: string;
  collectionDate: string;
  geographyScope: string;
  reviewer: string;
  approvalStatus: 'approved' | 'review-required';
  sourceIds: string[];
  notes: string;
};

export type RentEvidenceReference = {
  id: string;
  cityId: string;
  label: string;
  sourceClass: SourceType;
  evidenceType: RentEvidenceType;
  sourceName: string;
  sourceUrl: string | null;
  observedAt: string;
  collectedAt: string;
  legalBasis: string;
  permissionNotes: string;
  notes: string;
};

export type RentBatchObservation = {
  id: string;
  batchId: string;
  cityId: string;
  neighbourhoodId: string;
  propertyType: RentPropertyType;
  bedroomCount: RentBedroomCount;
  occupancyType: OccupancyType;
  furnishingStatus: FurnishingStatus;
  monthlyRent: number;
  maintenanceCharge: number | null;
  depositAmount: number | null;
  minimumValue: number | null;
  medianValue: number;
  maximumValue: number | null;
  observationDate: string;
  collectionDate: string;
  sourceClass: SourceType;
  evidenceType: RentEvidenceType;
  evidenceReferenceId: string;
  geographicPrecision: RentGeographicPrecision;
  contributorId: string;
  reviewer: string | null;
  reviewStatus: RentReviewStatus;
  outlierStatus: RentOutlierStatus;
  confidenceScore: number;
  duplicateOfObservationId: string | null;
  includesMaintenanceInRent: boolean;
  includesDepositInRent: boolean;
  privateAddressRedacted: boolean;
  notes: string;
};

export type RentEvidenceBatch = {
  id: string;
  cityId: string;
  collector: string;
  reviewer: string | null;
  collectionWindowStart: string;
  collectionWindowEnd: string;
  collectionMethodology: string;
  geographicScope: string;
  includedHousingTypes: string[];
  exclusionRules: string[];
  rawEvidenceReferenceIds: string[];
  observationIds: string[];
  duplicateCount: number;
  outlierCount: number;
  approvalStatus: RentReviewStatus;
  notes: string;
};

export type RentSegmentSummary = {
  id: string;
  cityId: string;
  neighbourhoodId: string;
  propertyType: RentPropertyType;
  bedroomCount: RentBedroomCount;
  occupancyType: OccupancyType;
  furnishingStatus: FurnishingStatus;
  publishable: boolean;
  observationIds: string[];
  independentEvidenceCount: number;
  contributorCount: number;
  sourceClassMix: SourceType[];
  observationCount: number;
  minimumValue: number;
  medianValue: number;
  maximumValue: number;
  interquartileRange: number;
  recencyDays: number;
  varianceScore: number;
  confidenceScore: number;
  reviewStatus: RentReviewStatus;
  notes: string;
};

export type RentWeight = {
  neighbourhoodId: string;
  weight: number;
  rationale: string;
};

export type RentCityModel = {
  id: string;
  cityId: string;
  bedroomCount: RentBedroomCount;
  occupancyType: OccupancyType;
  furnishingStatus: FurnishingStatus;
  weightingStrategy: RentWeightingStrategy;
  reproducible: boolean;
  observationIds: string[];
  segmentIds: string[];
  weights: RentWeight[];
  minimumValue: number;
  medianValue: number;
  maximumValue: number;
  confidenceScore: number;
  reviewStatus: RentReviewStatus;
  notes: string;
};

export type SourceManifestEntry = {
  sourceId: string;
  appliesTo: string[];
  rationale: string;
  transformationNotes: string;
  coverageSummary: string;
};

export type DatasetApproval = {
  approvedAt: string;
  approvedBy: string;
  runId: string;
  notes: string;
};

export type IngestionRunRecord = {
  runId: string;
  sourceId: string;
  startedAt: string;
  completedAt: string | null;
  status: IngestionRunStatus;
  recordsFetched: number;
  recordsAccepted: number;
  recordsRejected: number;
  validationErrors: string[];
  transformationVersion: string;
  contentHash: string;
  errorSummary: string | null;
};

export type CostOfLivingDataset = {
  datasetVersion: string;
  generatedAt: string;
  methodologyUrl: string;
  approval: DatasetApproval;
  countries: Country[];
  regions: Region[];
  cities: City[];
  neighbourhoods: Neighbourhood[];
  categories: ExpenseCategory[];
  items: ExpenseItem[];
  sources: DataSource[];
  sourceManifest: SourceManifestEntry[];
  observations: PriceObservation[];
  exchangeRates: ExchangeRateSnapshot[];
  assumptions: EditorialAssumption[];
  formulas: DerivationFormula[];
  groceryBaskets: GroceryBasket[];
  utilityProfiles: UtilityProfile[];
  editorialEvidence: EditorialEvidence[];
  rentEvidenceReferences: RentEvidenceReference[];
  rentEvidenceBatches: RentEvidenceBatch[];
  rentBatchObservations: RentBatchObservation[];
  rentSegmentSummaries: RentSegmentSummary[];
  rentCityModels: RentCityModel[];
  householdProfiles: HouseholdProfile[];
  lifestyleProfiles: LifestyleProfile[];
  cityContent: CityEditorialContent[];
  featuredComparisons: FeaturedComparison[];
  publicationThresholds: PublicationThresholds;
};
