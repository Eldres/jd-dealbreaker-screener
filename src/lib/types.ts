export type Env = {
  anthropicApiKey: string;
};

export type FetchResult = { ok: true; html: string } | { ok: false; error: string };

export type ExtractionResult = {
  coreLanguage: string | null;
  salaryMin: number | null;
  salaryMax: number | null;
  statedYearsRequired: number | null;
  noAiToolsRoundStated: boolean;
  extractionConfidence: 'high' | 'low';
};

export type ValidationOutcome = { valid: boolean; issues: string[] };

export type RetryResult = {
  status: 'ok' | 'retried-ok' | 'extraction-failed';
  result: ExtractionResult | null;
};

export type Flag = 'pass' | 'fail' | 'needs-review';

export type DealbreakerReport = {
  stackMismatch: Flag;
  interviewFormatMismatch: Flag;
  salaryFloor: Flag;
  seniorityMismatch: Flag;
};

export type ScreeningReport = {
  url: string;
  status: 'ok' | 'retried-ok' | 'extraction-failed' | 'fetch-failed';
  fields: ExtractionResult | null;
  dealbreakers: DealbreakerReport | null;
};

export type EvalItem = {
  url: string;
  groundTruthFields: ExtractionResult;
  groundTruthDealbreakers: DealbreakerReport;
};

export type EvalRunResult = {
  timestamp: string;
  fieldAccuracy: Record<string, number>;
  dealbreakerScores: Record<string, { precision: number; recall: number }>;
};
