const categoryThresholds = {
  rent: 0.3,
  groceries: 0.4,
  transport: 0.35,
  utilities: 0.35,
  healthcare: 0.4,
  dining: 0.4,
  education: 0.4,
  childcare: 0.4,
  fitness: 0.4,
  entertainment: 0.4,
  income: 0.35,
  demographics: 0.15,
};

const valueBounds = {
  rent: { min: 1, max: 500000 },
  groceries: { min: 0.1, max: 100000 },
  transport: { min: 0.1, max: 100000 },
  utilities: { min: 0.1, max: 100000 },
  healthcare: { min: 0.1, max: 100000 },
  dining: { min: 0.1, max: 100000 },
  education: { min: 0.1, max: 200000 },
  childcare: { min: 0.1, max: 200000 },
  fitness: { min: 0.1, max: 100000 },
  entertainment: { min: 0.1, max: 100000 },
  income: { min: 1, max: 1000000 },
  demographics: { min: 1, max: 100000000 },
};

function percentChange(previousValue, nextValue) {
  if (!previousValue || !nextValue) return null;
  return Math.abs(nextValue - previousValue) / previousValue;
}

export function detectObservationAnomalies({ approvedDataset, stagedObservations, sourceId, sourceRetrievedAt }) {
  const anomalies = [];
  const seenKeys = new Set();
  const activeApprovedObservations = approvedDataset.observations.filter(
    (observation) => observation.sourceId === sourceId && observation.supersededAt == null,
  );

  for (const observation of stagedObservations) {
    const duplicateKey = [observation.cityId, observation.neighbourhoodId ?? 'citywide', observation.itemId, observation.effectiveAt].join('::');
    if (seenKeys.has(duplicateKey)) {
      anomalies.push({ type: 'duplicate_observation', severity: 'warning', observationId: observation.id, message: `Duplicate staged observation key ${duplicateKey}.` });
    }
    seenKeys.add(duplicateKey);

    const categoryBounds = valueBounds[observation.categoryId];
    if (observation.medianValue != null && categoryBounds) {
      if (observation.medianValue < categoryBounds.min || observation.medianValue > categoryBounds.max) {
        anomalies.push({
          type: 'value_out_of_range',
          severity: 'warning',
          observationId: observation.id,
          message: `Median value ${observation.medianValue} is outside configured bounds for ${observation.categoryId}.`,
        });
      }
    }

    const previous = activeApprovedObservations.find(
      (entry) => entry.cityId === observation.cityId && (entry.neighbourhoodId ?? null) === (observation.neighbourhoodId ?? null) && entry.itemId === observation.itemId,
    );

    if (previous) {
      if (previous.currency !== observation.currency) {
        anomalies.push({
          type: 'currency_change',
          severity: 'warning',
          observationId: observation.id,
          message: `Currency changed from ${previous.currency} to ${observation.currency}.`,
        });
      }

      const change = percentChange(previous.medianValue, observation.medianValue);
      const threshold = categoryThresholds[observation.categoryId] ?? 0.4;
      if (change != null && change > threshold) {
        anomalies.push({
          type: 'large_price_change',
          severity: 'warning',
          observationId: observation.id,
          message: `Median value changed by ${(change * 100).toFixed(1)}% which exceeds the ${(threshold * 100).toFixed(0)}% threshold.`,
        });
      }
    }
  }

  if (activeApprovedObservations.length > 0 && stagedObservations.length < Math.max(1, Math.floor(activeApprovedObservations.length * 0.5))) {
    anomalies.push({
      type: 'record_count_drop',
      severity: 'warning',
      observationId: null,
      message: `Staged record count ${stagedObservations.length} is sharply lower than the active approved count ${activeApprovedObservations.length}.`,
    });
  }

  if (sourceRetrievedAt) {
    const ageDays = Math.round((Date.parse('2026-07-13T00:00:00Z') - Date.parse(sourceRetrievedAt)) / 86400000);
    if (ageDays > 365) {
      anomalies.push({
        type: 'stale_source',
        severity: 'warning',
        observationId: null,
        message: `Source snapshot is ${ageDays} days old.`,
      });
    }
  }

  return anomalies;
}
