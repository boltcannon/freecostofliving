import type { DataSource, SourceManifestEntry } from './schema';

export const dataSources: DataSource[] = [
  {
    id: 'editorial-model-2026',
    name: 'Free Cost of Living editorial baseline model',
    publisher: 'Free Cost of Living',
    url: 'https://freecostofliving.com/methodology',
    sourceType: 'editorial_estimate',
    geographicCoverage: [{ type: 'city', ids: ['mumbai', 'bengaluru', 'delhi', 'london', 'new-york'], label: 'All five seed cities' }],
    categories: ['rent', 'groceries', 'transport', 'utilities', 'healthcare', 'dining', 'entertainment', 'income'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'manual',
    reliabilityScore: 0.45,
    verificationStatus: 'editorial',
    parserId: null,
    notes:
      'Internal editorial model used to document transparent estimates where verified city-level pricing is still incomplete.',
    transformationNotes:
      'Values are manually maintained and should only bridge coverage gaps. They must not be promoted as verified source facts.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'illustrative-fallback-2026',
    name: 'Free Cost of Living illustrative fallback layer',
    publisher: 'Free Cost of Living',
    url: 'https://freecostofliving.com/methodology',
    sourceType: 'illustrative_fallback',
    geographicCoverage: [{ type: 'city', ids: ['mumbai', 'bengaluru', 'delhi', 'london', 'new-york'], label: 'All five seed cities' }],
    categories: ['demographics', 'education', 'childcare', 'fitness'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'manual',
    reliabilityScore: 0.2,
    verificationStatus: 'illustrative',
    parserId: null,
    notes:
      'Fallback values retained only to keep UI flows working until a stronger verified observation set is added.',
    transformationNotes:
      'Illustrative fallbacks should remain visually and semantically distinct from approved factual data.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'us-census-nyc-quickfacts-2025',
    name: 'U.S. Census Bureau QuickFacts: New York city, New York',
    publisher: 'U.S. Census Bureau',
    url: 'https://www.census.gov/quickfacts/fact/table/newyorkcitynewyork/PST045225',
    sourceType: 'government_dataset',
    geographicCoverage: [{ type: 'city', ids: ['new-york'], label: 'New York city, New York' }],
    categories: ['demographics', 'income', 'rent', 'utilities'],
    licence: 'Publicly accessible federal data; follow Census citation guidance.',
    attributionRequired: true,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'annual',
    reliabilityScore: 0.95,
    verificationStatus: 'verified',
    parserId: 'nyc-census-quickfacts-v1',
    notes:
      'Official U.S. Census reference used for population, median gross rent, broadband access context, and household income anchors. In this environment the public page was inspected successfully, but direct automated fetches returned HTTP 403, so ingestion currently supports a reviewed manual snapshot import path.',
    transformationNotes:
      'Parser extracts visible table values and maps only directly supported fields. Derived salary estimates remain labeled estimated.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'mta-fares-2026',
    name: 'Metropolitan Transportation Authority fares and tolls',
    publisher: 'Metropolitan Transportation Authority',
    url: 'https://www.mta.info/fares-tolls',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['new-york'], label: 'New York City transit system' }],
    categories: ['transport'],
    licence: null,
    attributionRequired: false,
    termsUrl: 'https://www.mta.info/terms-and-conditions',
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.92,
    verificationStatus: 'verified',
    parserId: 'mta-fares-v1',
    notes:
      'Official MTA fare guidance for New York subway and bus pricing, used as an anchor when estimating recurring transit costs.',
    transformationNotes:
      'Parser extracts the published base subway and bus fare. The monthly transit observation remains an estimated planning value derived from this anchor.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'tfl-fares-2026',
    name: 'Transport for London fares guidance',
    publisher: 'Transport for London',
    url: 'https://tfl.gov.uk/fares/',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['london'], label: 'London transport network' }],
    categories: ['transport'],
    licence: null,
    attributionRequired: true,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.9,
    verificationStatus: 'verified',
    parserId: null,
    notes:
      'Official TfL fare guidance page inspected in this repo, but no automated numeric extractor is wired yet because the landing page is navigation-heavy.',
    transformationNotes:
      'Current London transport estimates still rely on editorial modeling even though the official fare page has been inspected.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'dmrc-official-2026',
    name: 'Delhi Metro Rail Corporation official website',
    publisher: 'Delhi Metro Rail Corporation',
    url: 'https://delhimetrorail.com/',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['delhi'], label: 'Delhi Metro network' }],
    categories: ['transport'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: null,
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.82,
    verificationStatus: 'unverified',
    parserId: null,
    notes:
      'Official operator reference carried forward from the MVP manifest, but this repo has not yet captured a reviewable raw snapshot or parser.',
    transformationNotes:
      'Do not treat Delhi transport observations as parser-backed verified data until a raw snapshot and transform have been added.',
    inspectedAt: null,
  },
  {
    id: 'bmrcl-official-2026',
    name: 'Bangalore Metro Rail Corporation official website',
    publisher: 'Bangalore Metro Rail Corporation Limited',
    url: 'https://english.bmrc.co.in/fare-rules/',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['bengaluru'], label: 'Bengaluru Metro network' }],
    categories: ['transport'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.88,
    verificationStatus: 'verified',
    parserId: 'bmrcl-fare-rules-v1',
    notes:
      'Official BMRCL fare-rules page reviewed on 2026-07-13. The live page is Kannada-first on the English host, so the adapter stores only a reviewed raw fare anchor plus a derived monthly estimate.',
    transformationNotes:
      'The deterministic parser expects a reviewed manual snapshot so that tests stay offline and the numeric fare anchor remains auditable.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'bwssb-water-tariff-2025',
    name: 'BWSSB revised water tariff 2025 ready reckoner',
    publisher: 'Bengaluru Water Supply and Sewerage Board',
    url: 'https://bwssb.karnataka.gov.in/storage/pdf-files/WaterTariff-2025.pdf',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['bengaluru'], label: 'Bengaluru water and sewerage tariffs' }],
    categories: ['utilities'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.93,
    verificationStatus: 'verified',
    parserId: null,
    notes:
      'Official BWSSB tariff PDF reviewed on 2026-07-13. The domestic slab and sewerage charges are directly visible and suitable for manual snapshot normalization.',
    transformationNotes:
      'Current Bengaluru utility totals use the published domestic slab rates plus explicit consumption assumptions rather than a generic citywide bill estimate.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'bmtc-official-2025',
    name: 'BMTC passenger bus fares and passes',
    publisher: 'Bengaluru Metropolitan Transport Corporation',
    url: 'https://mybmtc.karnataka.gov.in/new-page/Passenger%20bus%20fares/en',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['bengaluru'], label: 'Bengaluru city bus fares and passes' }],
    categories: ['transport'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.81,
    verificationStatus: 'verified',
    parserId: null,
    notes:
      'Official BMTC routes and fare surface reviewed on 2026-07-13. The public fare materials are mixed across HTML and PDFs, so the repo currently uses this as a reviewed source reference rather than a deterministic parser-backed feed.',
    transformationNotes:
      'Do not promote BMTC fares into approved observations until a stable machine-readable or manually snapshotted fare table is committed.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'karnataka-economic-survey-2025',
    name: 'Karnataka Economic Survey 2024-25',
    publisher: 'Department of Planning, Programme Monitoring and Statistics, Government of Karnataka',
    url: 'https://planning.karnataka.gov.in/uploads/media_to_upload1751369764.pdf',
    sourceType: 'government_dataset',
    geographicCoverage: [{ type: 'region', ids: ['karnataka'], label: 'Karnataka state-level income and employment context' }],
    categories: ['income'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'annual',
    reliabilityScore: 0.88,
    verificationStatus: 'verified',
    parserId: null,
    notes:
      'Official Karnataka Economic Survey PDF downloaded on 2026-07-13 as a state-level salary and employment context source. It is not yet normalized into a page-level numeric extractor in this repo.',
    transformationNotes:
      'Use only for labeled salary-context derivations until a page-level earnings table is snapshotted and extracted.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'jio-fiber-plans-2026',
    name: 'JioFiber prepaid broadband plans',
    publisher: 'Reliance Jio Infocomm Ltd.',
    url: 'https://www.jio.com/selfcare/plans/fiber/fiber-prepaid-plans-home/',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'country', ids: ['india'], label: 'India broadband plan benchmark' }],
    categories: ['utilities'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.76,
    verificationStatus: 'verified',
    parserId: null,
    notes:
      'Official provider broadband plan page reviewed on 2026-07-13 and used as one input to a documented broadband benchmark, not as a claim that one plan equals the city average.',
    transformationNotes:
      'Broadband benchmarks should be described as plan-mix estimates derived from provider pages, not direct citywide market averages.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'jio-postpaid-plans-2026',
    name: 'Jio postpaid mobile plans',
    publisher: 'Reliance Jio Infocomm Ltd.',
    url: 'https://www.jio.com/selfcare/plans/mobility/postpaid-plans-list/',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'country', ids: ['india'], label: 'India mobile plan benchmark' }],
    categories: ['utilities'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.74,
    verificationStatus: 'verified',
    parserId: null,
    notes:
      'Official provider postpaid page reviewed on 2026-07-13 and used as one input to a documented mobile benchmark, not as a literal Bengaluru market average.',
    transformationNotes:
      'Mobile benchmarks should remain labeled as provider-plan proxies until a stronger regulatory tariff dataset is normalized.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'bengaluru-reviewed-editorial-2026',
    name: 'Free Cost of Living Bengaluru reviewed editorial workbook',
    publisher: 'Free Cost of Living',
    url: 'https://freecostofliving.com/methodology',
    sourceType: 'editorial_estimate',
    geographicCoverage: [{ type: 'city', ids: ['bengaluru'], label: 'Bengaluru reviewed editorial layer' }],
    categories: ['rent', 'groceries', 'utilities', 'income', 'dining', 'healthcare'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'manual',
    reliabilityScore: 0.68,
    verificationStatus: 'editorial',
    parserId: null,
    notes:
      'Controlled editorial layer for Bengaluru categories that still lack a stable official city-level feed. Each approved observation must remain traceable to a reviewed evidence record and explicit assumptions.',
    transformationNotes:
      'Reviewed editorial observations may support publication only when clearly labeled and paired with evidence, freshness, and reproducible methodology.',
    inspectedAt: '2026-07-13',
  },
  {
    id: 'mumbai-metro-official-2026',
    name: 'Mumbai Metro One official website',
    publisher: 'Mumbai Metro One Pvt. Ltd.',
    url: 'https://www.mumbaimetroone.com/',
    sourceType: 'official_pricing',
    geographicCoverage: [{ type: 'city', ids: ['mumbai'], label: 'Mumbai Metro network' }],
    categories: ['transport'],
    licence: null,
    attributionRequired: false,
    termsUrl: null,
    retrievedAt: null,
    expectedUpdateFrequency: 'ad_hoc',
    reliabilityScore: 0.82,
    verificationStatus: 'unverified',
    parserId: null,
    notes:
      'Official operator reference carried forward from the MVP manifest, but this repo has not yet committed a parser-backed raw snapshot.',
    transformationNotes:
      'Mumbai transport observations remain estimate-backed until the source is fetched, snapshotted, and transformed.',
    inspectedAt: null,
  },
  {
    id: 'ecb-eurofxref-daily',
    name: 'ECB euro foreign exchange reference rates',
    publisher: 'European Central Bank',
    url: 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml',
    sourceType: 'public_dataset',
    geographicCoverage: [{ type: 'country', ids: ['united-kingdom', 'united-states', 'india'], label: 'Daily reference rates for supported currencies' }],
    categories: ['income', 'rent', 'groceries', 'transport', 'utilities', 'healthcare', 'dining', 'education', 'childcare', 'fitness', 'entertainment'],
    licence: null,
    attributionRequired: true,
    termsUrl: null,
    retrievedAt: '2026-07-13',
    expectedUpdateFrequency: 'daily',
    reliabilityScore: 0.94,
    verificationStatus: 'verified',
    parserId: 'ecb-eurofxref-v1',
    notes:
      'Official exchange-rate reference feed intended to replace hardcoded conversion constants in the calculator.',
    transformationNotes:
      'Parser captures only the supported currencies needed by the project and stores immutable rate-date snapshots for historical compatibility.',
    inspectedAt: '2026-07-13',
  },
];

export const sourceManifest: SourceManifestEntry[] = [
  {
    sourceId: 'editorial-model-2026',
    appliesTo: ['all-five-seed-cities'],
    rationale:
      'Provides a documented bridge between sparse public city-level observations and the current MVP requirement for full calculator coverage.',
    transformationNotes:
      'Editorial values remain in approved data only until a staged parser-backed observation supersedes them.',
    coverageSummary:
      'Cross-city estimates for rent, groceries, utilities, healthcare, leisure, and salary context.',
  },
  {
    sourceId: 'illustrative-fallback-2026',
    appliesTo: ['all-five-seed-cities'],
    rationale:
      'Prevents unsupported precision claims by explicitly marking weak or missing values as illustrative instead of factual.',
    transformationNotes:
      'Illustrative values should not be silently promoted during approval.',
    coverageSummary:
      'Fallback population and optional-category placeholders where the current repo has no verified or estimated replacement.',
  },
  {
    sourceId: 'us-census-nyc-quickfacts-2025',
    appliesTo: ['new-york'],
    rationale:
      'Adds a high-reliability public dataset anchor for population, rent context, broadband access, and income context in New York.',
    transformationNotes:
      'Only directly visible table values are transformed into observations; modeled salary guidance remains estimated.',
    coverageSummary:
      'New York city population estimate, median gross rent context, household broadband access, and household income anchors.',
  },
  {
    sourceId: 'mta-fares-2026',
    appliesTo: ['new-york'],
    rationale:
      'Adds an official transport pricing anchor for New York transit.',
    transformationNotes:
      'Transforms the published subway and bus base fare into a reviewable transport anchor rather than pretending the page publishes a monthly pass.',
    coverageSummary:
      'Base subway and bus fare guidance used to support recurring transit estimates.',
  },
  {
    sourceId: 'tfl-fares-2026',
    appliesTo: ['london'],
    rationale:
      'Documents the official London transport fares entry point that informs the current London transit estimate.',
    transformationNotes:
      'No parser is committed yet because the current inspected page is a navigation hub rather than a stable numeric endpoint.',
    coverageSummary:
      'Official London fares guidance page inspected, but not yet transformed into numeric approved observations.',
  },
  {
    sourceId: 'dmrc-official-2026',
    appliesTo: ['delhi'],
    rationale:
      'Reserves a Delhi transit source slot without overstating current verification.',
    transformationNotes:
      'No raw snapshot or parser has been committed yet.',
    coverageSummary:
      'Placeholder for future Delhi transport ingestion.',
  },
  {
    sourceId: 'bmrcl-official-2026',
    appliesTo: ['bengaluru'],
    rationale:
      'Provides a verified Bengaluru metro fare anchor that can support reproducible recurring transport estimates.',
    transformationNotes:
      'A reviewed raw snapshot and parser-backed transport estimate now exist; the city still needs bus-fare normalization for fuller transport coverage.',
    coverageSummary:
      'Official Bengaluru Metro fare anchor and derived monthly commute estimate.',
  },
  {
    sourceId: 'bwssb-water-tariff-2025',
    appliesTo: ['bengaluru'],
    rationale:
      'Adds an official Bengaluru water and sewerage tariff anchor for utility calculations.',
    transformationNotes:
      'Current utility profiles derive monthly charges from the published slab rates plus documented household-consumption assumptions.',
    coverageSummary:
      'Bengaluru domestic water tariff slabs and sewerage charges from the official BWSSB tariff PDF.',
  },
  {
    sourceId: 'bmtc-official-2025',
    appliesTo: ['bengaluru'],
    rationale:
      'Documents the official Bengaluru city-bus fare and passes surface even though deterministic extraction is still pending.',
    transformationNotes:
      'BMTC is currently a verified source reference and publication note, not yet a parser-backed approved fare observation.',
    coverageSummary:
      'Official BMTC fare and passes entry points for future bus-fare normalization.',
  },
  {
    sourceId: 'karnataka-economic-survey-2025',
    appliesTo: ['bengaluru', 'karnataka'],
    rationale:
      'Provides a government salary and employment context source for Bengaluru until a stronger city-level earnings series is normalized.',
    transformationNotes:
      'Salary observations derived from this source must stay labeled as context-driven estimates rather than direct citywide salary facts.',
    coverageSummary:
      'Karnataka state-level economic survey used for salary and employment context.',
  },
  {
    sourceId: 'jio-fiber-plans-2026',
    appliesTo: ['bengaluru', 'india'],
    rationale:
      'Provides an official broadband plan benchmark input for Bengaluru utility modeling.',
    transformationNotes:
      'Use only as one provider input in a broader benchmark, not as a claim that one provider plan equals the city average.',
    coverageSummary:
      'Official broadband plan page used for documented broadband benchmarking.',
  },
  {
    sourceId: 'jio-postpaid-plans-2026',
    appliesTo: ['bengaluru', 'india'],
    rationale:
      'Provides an official mobile plan benchmark input for Bengaluru utility modeling.',
    transformationNotes:
      'Use only as one provider input in a broader benchmark, not as a claim that one provider plan equals the city average.',
    coverageSummary:
      'Official postpaid mobile plan page used for documented mobile benchmarking.',
  },
  {
    sourceId: 'bengaluru-reviewed-editorial-2026',
    appliesTo: ['bengaluru'],
    rationale:
      'Keeps weak Bengaluru categories in a controlled reviewed-editorial lane instead of overstating them as official facts.',
    transformationNotes:
      'Editorial observations remain distinguishable from government or operator data and require linked evidence records for publication support.',
    coverageSummary:
      'Reviewed editorial support for Bengaluru rent, groceries, utilities, income, dining, and healthcare gaps.',
  },
  {
    sourceId: 'mumbai-metro-official-2026',
    appliesTo: ['mumbai'],
    rationale:
      'Reserves a Mumbai transit source slot without overstating current verification.',
    transformationNotes:
      'No raw snapshot or parser has been committed yet.',
    coverageSummary:
      'Placeholder for future Mumbai transport ingestion.',
  },
  {
    sourceId: 'ecb-eurofxref-daily',
    appliesTo: ['all-supported-conversions'],
    rationale:
      'Provides a source-aware, dated exchange-rate feed for calculator conversions.',
    transformationNotes:
      'Only supported currencies are transformed and cached. Public page rendering never fetches rates live.',
    coverageSummary:
      'EUR base rates used to derive INR, GBP, and USD conversions for the public calculator.',
  },
];
