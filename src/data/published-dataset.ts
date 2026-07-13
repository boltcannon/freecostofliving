import approvedDataset from '../../data/approved/current.dataset.json' with { type: 'json' };
import type { CostOfLivingDataset } from './schema';

export function loadPublishedDataset(): CostOfLivingDataset {
  return approvedDataset as CostOfLivingDataset;
}
