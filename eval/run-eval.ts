import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { screenPosting } from '../src/lib/agent';
import { loadEnv } from '../src/lib/env';
import { computeFieldAccuracy, aggregateFieldAccuracy, computeDealbreakerPrecisionRecall, type ScoredField } from './scoring';
import { EvalItemSchema } from './eval-set.schema';
import type { EvalItem, EvalRunResult, DealbreakerReport } from '../src/lib/types';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Every rule needs-review, same as a low-confidence screenPosting result. Used so a
// fetch-failed/extraction-failed item is excluded from precision/recall for every
// rule (needs-review predictions are excluded), while still counting as a field miss.
const ALL_NEEDS_REVIEW: DealbreakerReport = {
  stackMismatch: 'needs-review',
  interviewFormatMismatch: 'needs-review',
  salaryFloor: 'needs-review',
  seniorityMismatch: 'needs-review',
};

export async function runEval(evalSet: EvalItem[]): Promise<EvalRunResult> {
  const fieldResults: Record<string, boolean>[] = [];
  const predictedDealbreakers: DealbreakerReport[] = [];
  const groundTruthDealbreakers: DealbreakerReport[] = [];

  for (const item of evalSet) {
    // screenPosting can reject outright (e.g. the extraction API call erroring on a
    // posting whose fetched/extracted text is empty), rather than resolving with a
    // fetch-failed/extraction-failed status. Treat that the same as those statuses,
    // a miss for this item, instead of letting one bad posting crash the whole run.
    const report = await screenPosting(item.url).catch(
      (): { status: 'extraction-failed'; fields: null; dealbreakers: null } => ({
        status: 'extraction-failed',
        fields: null,
        dealbreakers: null,
      }),
    );

    if (report.status === 'fetch-failed' || report.status === 'extraction-failed' || !report.fields || !report.dealbreakers) {
      const allMiss = Object.fromEntries(
        (Object.keys(item.groundTruthFields) as (keyof typeof item.groundTruthFields)[])
          .filter((key) => key !== 'extractionConfidence')
          .map((key) => [key, false]),
      ) as Record<ScoredField, boolean>;
      fieldResults.push(allMiss);
      predictedDealbreakers.push(ALL_NEEDS_REVIEW);
      groundTruthDealbreakers.push(item.groundTruthDealbreakers);
      continue;
    }

    fieldResults.push(computeFieldAccuracy(report.fields, item.groundTruthFields));
    predictedDealbreakers.push(report.dealbreakers);
    groundTruthDealbreakers.push(item.groundTruthDealbreakers);
  }

  const fieldAccuracy = aggregateFieldAccuracy(fieldResults);
  const dealbreakerScores = computeDealbreakerPrecisionRecall(predictedDealbreakers, groundTruthDealbreakers);

  const result: EvalRunResult = {
    timestamp: new Date().toISOString(),
    fieldAccuracy,
    dealbreakerScores,
  };

  const resultsDir = path.join(__dirname, 'results');
  mkdirSync(resultsDir, { recursive: true });
  const fileSafeTimestamp = result.timestamp.replace(/[:.]/g, '-');
  writeFileSync(path.join(resultsDir, `${fileSafeTimestamp}.json`), JSON.stringify(result, null, 2));

  return result;
}

// Only run the real eval when this file is executed directly (`npx tsx eval/run-eval.ts`),
// not when it's imported by run-eval.test.ts.
if (import.meta.url === `file://${process.argv[1]}`) {
  loadEnv();
  const raw = JSON.parse(readFileSync(path.join(__dirname, 'eval-set.json'), 'utf-8'));
  const evalSet = raw.map((item: unknown) => EvalItemSchema.parse(item));
  const result = await runEval(evalSet);
  console.log(JSON.stringify(result, null, 2));
}
