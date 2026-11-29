import type { ExtractionResult, DealbreakerReport, Flag } from '../src/lib/types';

// extractionConfidence has no ground truth, so it is never scored.
export type ScoredField = Exclude<keyof ExtractionResult, 'extractionConfidence'>;

const SCORED_FIELDS: ScoredField[] = [
  'coreLanguage',
  'salaryMin',
  'salaryMax',
  'statedYearsRequired',
  'noAiToolsRoundStated',
];

const RULE_KEYS: (keyof DealbreakerReport)[] = [
  'stackMismatch',
  'interviewFormatMismatch',
  'salaryFloor',
  'seniorityMismatch',
];

export function computeFieldAccuracy(
  predicted: ExtractionResult,
  groundTruth: ExtractionResult,
): Record<ScoredField, boolean> {
  const result = {} as Record<ScoredField, boolean>;
  for (const field of SCORED_FIELDS) {
    result[field] = predicted[field] === groundTruth[field];
  }
  return result;
}

export function aggregateFieldAccuracy(perItemResults: Record<string, boolean>[]): Record<string, number> {
  const result: Record<string, number> = {};
  if (perItemResults.length === 0) return result;
  const fieldNames = new Set(perItemResults.flatMap((item) => Object.keys(item)));
  for (const name of fieldNames) {
    const correct = perItemResults.filter((item) => item[name] === true).length;
    result[name] = correct / perItemResults.length;
  }
  return result;
}

// fail is the positive class. needs-review predictions are excluded for that rule on that item.
export function computeDealbreakerPrecisionRecall(
  predicted: DealbreakerReport[],
  groundTruth: DealbreakerReport[],
): Record<keyof DealbreakerReport, { precision: number; recall: number }> {
  const result = {} as Record<keyof DealbreakerReport, { precision: number; recall: number }>;
  for (const rule of RULE_KEYS) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    predicted.forEach((pred, i) => {
      const predFlag: Flag = pred[rule];
      if (predFlag === 'needs-review') return;
      const truthFlag: Flag = groundTruth[i][rule];
      const predictedPositive = predFlag === 'fail';
      const actualPositive = truthFlag === 'fail';
      if (predictedPositive && actualPositive) tp++;
      else if (predictedPositive && !actualPositive) fp++;
      else if (!predictedPositive && actualPositive) fn++;
    });
    result[rule] = {
      precision: tp + fp === 0 ? 0 : tp / (tp + fp),
      recall: tp + fn === 0 ? 0 : tp / (tp + fn),
    };
  }
  return result;
}
