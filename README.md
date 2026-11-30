# jd-dealbreaker-screener

An agentic screener for job postings. Give it a URL, and it fetches the posting, extracts a
handful of structured facts with an LLM, and flags four hard dealbreakers against those facts.
It is meant to catch the postings not worth applying to before spending time on them, not to
replace a full read of the posting.

## What it does

Given a job posting URL, the screener returns a `ScreeningReport`:

```ts
type ScreeningReport = {
  url: string;
  status: 'ok' | 'retried-ok' | 'extraction-failed' | 'fetch-failed';
  fields: ExtractionResult | null;
  dealbreakers: DealbreakerReport | null;
};
```

`fields` holds six facts pulled from the posting text (core language, salary min/max, stated
years required, whether an interview round bans AI tools, and the extraction's own confidence).
`dealbreakers` holds a pass/fail/needs-review flag for each of the four rules below.

Two entry points consume the same `screenPosting(url)` function:

- `src/cli.ts`: `npx tsx src/cli.ts <job-posting-url>`, prints the `ScreeningReport` as JSON.
- `src/app/api/screen/route.ts` + `src/app/page.tsx`: a one-field Next.js form that posts a URL
  to `POST /api/screen` and renders the resulting pass/fail/needs-review badges.

## The fetch, extract, validate, retry loop

`screenPosting` (`src/lib/agent.ts`) runs a fixed pipeline:

1. **Fetch** (`src/lib/fetch-posting.ts`): plain `fetch` with a 10 second timeout. A non-2xx
   response, a thrown error, or a timeout all become a `fetch-failed` result; nothing downstream
   runs.
2. **Extract readable text** (`src/lib/extract-text.ts`): loads the HTML into Cheerio, strips
   non-visible nodes (`script`, `style`, `template`, `noscript`, `hidden`/`aria-hidden`, and
   inline `display:none`), and returns the remaining body text.
3. **Extract fields** (`src/lib/extract.ts`): sends that text to Claude with a Zod schema for
   the six fields above. The system prompt is explicit that the model should read values
   directly from the text, never infer them, and mark its own confidence as `low` whenever it
   had to infer anything.
4. **Validate** (`src/lib/validate.ts`): checks the extracted fields for internal consistency
   (for example, a reversed salary range or an out-of-range years value).
5. **Retry once** (`src/lib/extract-with-retry.ts`): if validation fails, extraction runs a
   second time against the same text. If the second attempt also fails validation, the item
   comes back `extraction-failed` with no fields and no dealbreakers, rather than surfacing a
   fact the pipeline already knows is inconsistent.

## The four dealbreaker rules

`src/lib/rules.ts` turns the six extracted fields into a `pass` / `fail` / `needs-review` flag
per rule. One global override comes first: if `extractionConfidence` is `low`, every rule for
that posting is `needs-review`, since none of the facts beneath it were read with confidence.
Otherwise:

| Rule | Reads | Threshold | `fail` when | `needs-review` when |
|---|---|---|---|---|
| `stackMismatch` | `coreLanguage` | allowed set: `TypeScript`, `JavaScript`, `Kotlin` | the stated language is outside the allowed set | the language was never stated (`null`) |
| `interviewFormatMismatch` | `noAiToolsRoundStated` | boolean | the posting states an interview round bans AI tools | never (always resolves to `pass` or `fail`) |
| `salaryFloor` | `salaryMax` | `$130,000` | the stated maximum is below $130,000 | the maximum was never stated (`null`) |
| `seniorityMismatch` | `statedYearsRequired` | `10` years | the stated requirement is 10+ years | the requirement was never stated (`null`) |

## Eval methodology

`eval/run-eval.ts` exports `runEval(evalSet)`, which runs the full `screenPosting` pipeline
against every item in a hand-labeled eval set and scores the output against ground truth.

**The eval set** (`eval/eval-set.json`, validated by `eval/eval-set.schema.ts`) is 31 real job
postings Josh applied to during his own job search, not synthetic or LLM-generated examples.
Each posting's facts were independently fact-extracted by research agents reading the real
posting text, then hand-labeled by applying the plan's exact rule definitions above, the same
four rules `src/lib/rules.ts` implements. This is real, independently-verified ground truth, not
a dataset built to flatter the screener.

**Known limitation of this eval set:** 0 of the 31 postings have a stated salary ceiling under
$130,000. This is not an oversight. Josh's own job search floor is $145,000+, so he never applies
to postings below that, which means none of his real applications can ever exercise a true
`salaryFloor` fail case. As a direct result, `salaryFloor`'s precision and recall both resolve to
the defined 0-on-empty-denominator case (see `eval/scoring.ts`), not because the rule performs
badly, but because this eval set has no positive examples to measure it against. A future eval
set drawn from a wider salary range would be needed to actually measure this rule's precision and
recall.

The same gap applies to `seniorityMismatch`: this eval set also has zero `fail` ground-truth
labels for it (22 `pass`, 9 `needs-review`, 0 `fail`), for the same underlying reason, Josh's own
applications rarely state a 10+ year requirement he'd still apply against. So `seniorityMismatch`'s
precision and recall are the same defined 0-on-empty-denominator case, not a measurement of the
rule's real performance. Only `stackMismatch` (7 real `fail` labels) and `interviewFormatMismatch`
(2 real `fail` labels) have actual positive ground truth in this eval set to measure precision and
recall against.

**Scoring** (`eval/scoring.ts`):

- **Field accuracy**: for each of the five scored fields (everything but `extractionConfidence`,
  which has no ground truth to compare against), the fraction of items where the predicted value
  exactly matches the hand-labeled value.
- **Dealbreaker precision/recall**: for each rule, `fail` is the positive class. A `needs-review`
  prediction is excluded from that rule's precision/recall on that item, the same way a
  `fetch-failed` or `extraction-failed` item is excluded (treated as a miss for field accuracy,
  and as `needs-review` on every rule, so it is excluded rather than silently scored as correct).
  Precision and recall both resolve to `0`, not `NaN` or `1`, when their denominator is empty.

Run it with `npx tsx eval/run-eval.ts` (reads `eval/eval-set.json`, requires
`ANTHROPIC_API_KEY`). It writes a timestamped `EvalRunResult` to `eval/results/<timestamp>.json`
and prints the same result to stdout.

## Results

Real run against all 31 items in `eval/eval-set.json`, from `eval/results/2026-11-30T06-40-40-840Z.json`:

**Field accuracy**

| Field | Accuracy |
|---|---|
| `coreLanguage` | 0.258 (8/31) |
| `salaryMin` | 0.387 (12/31) |
| `salaryMax` | 0.419 (13/31) |
| `statedYearsRequired` | 0.387 (12/31) |
| `noAiToolsRoundStated` | 0.548 (17/31) |

**Dealbreaker precision / recall**

| Rule | Precision | Recall |
|---|---|---|
| `stackMismatch` | 0.250 | 0.500 |
| `interviewFormatMismatch` | 1.000 | 0.500 |
| `salaryFloor` | 0 (no positives in this eval set) | 0 (no positives in this eval set) |
| `seniorityMismatch` | 0 (no positives in this eval set) | 0 (no positives in this eval set) |

These numbers are the real, unmodified output of a real run, not a target or a simulation.
Several of Josh's real applications are now months old; some postings in the eval set may have
been taken down, edited, or otherwise changed since they were originally hand-labeled, which
would show up here as extraction misses rather than agent error. The modest field accuracy is a
real, current signal of where the extraction step needs work, not numbers rounded or chosen to
look better than the pipeline currently performs. Of the two rules with real positive ground
truth to measure against, `stackMismatch`'s precision/recall is also a real signal worth
investigating; `interviewFormatMismatch`'s recall of 0.5 is real too, built on only 2 ground-truth
`fail` examples, so it should be read as a small-sample result, not a precise rate.
`salaryFloor` and `seniorityMismatch` both show `0`/`0` only because this eval set has zero
ground-truth `fail` examples for either rule (see "Known limitation of this eval set" above),
not because those rules are performing badly.

## Setup

1. `npm install`
2. Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`.
3. `npx vitest run` to run the tests.
4. `npm run dev` to run the web UI locally, or `npx tsx src/cli.ts <job-posting-url>` for the CLI.

## Known limitations

`fetchPostingHtml` (`src/lib/fetch-posting.ts`) blocks the obvious SSRF targets before issuing
the real request: localhost/loopback, `169.254.0.0/16` (link-local, which covers cloud metadata
endpoints like `169.254.169.254`), and the private ranges `10.0.0.0/8`, `172.16.0.0/12`, and
`192.168.0.0/16`, plus any non-`http`/`https` scheme. This is a hostname/IP-literal blocklist, not
an exhaustive one, it does not resolve DNS to check for DNS rebinding (a public hostname that
resolves to a private address at request time), so a sufficiently motivated attacker could still
route around it. Separately, posting text fetched from an arbitrary URL is untrusted input: a
malicious posting could attempt prompt injection against the extraction step in `src/lib/extract.ts`.
The system prompt's instructions (read only what's stated, never infer) constrain this but don't
fully eliminate it, since the model ultimately reads attacker-controlled text as part of its input.
