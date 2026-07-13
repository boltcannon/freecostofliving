import { bmrclFareRulesAdapter } from './bmrcl-fare-rules.mjs';
import { ecbEuroFxRefAdapter } from './ecb-eurofxref.mjs';
import { mtaFaresAdapter } from './mta-fares.mjs';
import { nycCensusQuickFactsAdapter } from './nyc-census-quickfacts.mjs';

const adapters = [nycCensusQuickFactsAdapter, mtaFaresAdapter, bmrclFareRulesAdapter, ecbEuroFxRefAdapter];

export function getAdapter(sourceId) {
  const adapter = adapters.find((entry) => entry.sourceId === sourceId);
  if (!adapter) {
    throw new Error(`No ingestion adapter is configured for "${sourceId}".`);
  }
  return adapter;
}

export function listAdapterSourceIds() {
  return adapters.map((adapter) => adapter.sourceId);
}
