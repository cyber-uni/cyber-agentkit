# Evidence

## Claim E01

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: promptfoo assertions and metrics
- URL: https://www.promptfoo.dev/docs/configuration/expected-outputs/
- Type: official docs

Notes:
- Each assertion has `weight` (default 1). The test score is the weighted average of assertion scores. Averaging does not rescale scores.
- A test-level `threshold` passes when that aggregate is at least the threshold. Omit it and every nonzero-weight assertion must pass.
- `weight: 0` makes that assertion pass and drops its score from the aggregate. Named metrics still keep the measured value, using unit weight for metric aggregation.
- A `metric` name groups assertions into named scores. `derivedMetrics` computes a later formula from those names.
- This is weight inside one case. The page does not assign a weight to a case or to a category of cases.

## Claim E02

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: promptfoo command line
- URL: https://www.promptfoo.dev/docs/usage/command-line/
- Type: official docs

Notes:
- `promptfoo eval` exits 100 when at least one test fails or the pass rate is below `PROMPTFOO_PASS_RATE_THRESHOLD`. That variable is a percentage and defaults to 100. Any other error exits 1. `PROMPTFOO_FAILED_TEST_EXIT_CODE` overrides the failure code.
- `--repeat` runs each test that many times. `--filter-sample N` runs a random sample of N tests. `--filter-sample-seed` makes that sample repeatable. `--filter-first-n` and `--filter-range` take a prefix or an index slice. The range is applied before `--repeat` expansion.
- `--filter-failing` reruns tests that failed or errored in a previous eval. `--filter-failing-only` keeps assertion failures and drops errors. `promptfoo retry` reruns ERROR results in place and keeps the old error if the retry itself fails.
- Resume reuses the original runtime options, skips completed test/prompt pairs, and ignores flags that would change test ordering so indices stay aligned.
- The page does not describe quarantine, pass^k, a heavy-phase exemption, or stopping the suite at the first failure. A sampled run is an ordinary eval, not a partial result.

## Claim E03

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: promptfoo test cases
- URL: https://www.promptfoo.dev/docs/configuration/test-cases/
- Type: official docs

Notes:
- `options.repeat` on one test overrides the global repeat for that test. Repeat indexes use separate cache entries.
- CSV metadata columns `__metadata:<key>` are filterable, including a column the docs name `difficulty`. Filtering by that label is selection, not a difficulty score.
- The configuration reference (https://www.promptfoo.dev/docs/configuration/reference/) repeats the same fields: assertion `weight` and `metric`, test `threshold` and `metadata`, and `commandLineOptions.filterSample` / `filterFailing`. It does not add case-level category weights.

## Claim E04

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: Claude Code plugin evals
- URL: https://code.claude.com/docs/en/plugin-evals
- Type: official docs

Notes:
- Each case runs three times by default. A run's score is the weighted fraction of graders that passed. The case score is the mean of its runs. A case passes when the with-arm score is at least `--threshold` (default 1.0). Any case below the threshold makes the command exit 1.
- Grader `weight` defaults to 1 and is a positive relative weight inside the run. Suite score is the mean of the per-case with-plugin scores, so cases count equally.
- The with-arm minus the without-arm, `Δ`, is reported and never changes the exit code. Some graders, including a skill-fired check, are excluded from the score in both arms and shown as indicators.
- An `llm` grader passes when a judge votes PASS on at least two of three votes. The report shows those votes. The page does not turn agreement into a suite gate.
- `--max-cost-usd` is checked before each run starts. Already-started runs finish. If any run is left unstarted, the command exits 2 and writes `partial: true`. The docs say to leave partial results out of trend charts. Concurrency keeps case order. `--tag` filters cases. There is no documented sample that always includes a load-bearing subset, and no documented quarantine.

## Claim E05

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: Inspect scoring metrics
- URL: https://inspect.aisi.org.uk/metrics.html
- Type: official docs

Notes:
- Epochs reduce many scores per sample. Built-in reducers include `mean`, `majority`, `pass_at_{k}`, and `pass_k_{k}`. The page defines `pass_at_{k}` as the probability of at least one correct sample in k epochs and links https://arxiv.org/pdf/2107.03374. It defines `pass_k_{k}` as the probability that all k attempts succeed and links https://arxiv.org/pdf/2406.12045.
- The scorer reference (https://inspect.aisi.org.uk/reference/inspect_ai.scorer.html) says `pass_k` is the draw-without-replacement estimator `C(correct, k) / C(total, k)`, and that both `pass_at_{k}` and `pass_k_{k}` are unscored when fewer than k epochs have a usable value.
- `grouped(accuracy(), "category")` reports one metric per metadata value. The default `"all"` metric averages samples, so a larger group dominates. `all="groups"` instead takes the mean of the group values, so each group counts once. The page does not attach numeric weights such as 5, 5, 3, 2, 1.
- `krippendorff_alpha()` is a metric over per-judge ratings collected with the `collect` reducer. The page does not say a low alpha fails the eval.
- `stderr()`, `bootstrap_stderr()`, and `ci()` / `ci_wilson()` report uncertainty. They are metrics, not a stopping rule.

## Claim E06

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: Inspect early stopping and datasets
- URL: https://inspect.aisi.org.uk/early-stopping.html
- Type: official docs

Notes:
- A task may set `early_stopping` to an object that can skip a sample or epoch after seeing earlier scores. The page names three uses: stop a sample after consistent epoch results, focus time on samples near a capability boundary, and skip samples unlikely to add signal. Those uses are reasons to write a stopping class. The page does not ship an information-gain order.
- It points at the Optstop package for adaptive optimal stopping.
- Dataset loading (https://inspect.aisi.org.uk/datasets.html) can `filter` on metadata, slice, and shuffle with a seed (`--sample-shuffle` or `shuffle=42`). Hugging Face loads require a named `split`. That is the dataset's own split, not a canary Inspect holds back.
- CLI options (https://inspect.aisi.org.uk/options.html): `--limit` takes a maximum or a range, `--epochs` repeats each sample, `--epochs-reducer` selects `pass_at_{k}` or `pass_k_{k}`.

## Claim E07

Date: 2026-12-13
Status: supports
Confidence: medium

Source:
- Label: optstop README
- URL: https://github.com/UKGovernmentBEIS/optstop
- Type: maintainer

Notes:
- optstop implements Bayesian optimal stopping for LLM evaluations and an Inspect `EarlyStopping` adapter. It is not on PyPI; the README says to install from GitHub. It cites Pilditch, "Knowing When to Stop: Bayesian Optimal Stopping for LLM Evaluations" (arXiv:2608.14425). This note did not re-read that paper.
- Stopping uses a CI-width target. Defaults in the README are `delta_item` 0.05 and `delta_cap` 0.05. Below `low_performance_threshold` (default 0.01) automatic stops are suppressed.
- Items are processed in dataframe order. The README says sorted input can bias the stopped subsample and recommends `shuffle_items=True`. That is a warning about order, not a scheduler that picks the next case by information per cost.
- No production report of optstop on a named public suite was in the README sections read.

## Claim E08

Date: 2026-12-13
Status: mixed
Confidence: high

Source:
- Label: Anthropic, Demystifying evals for AI agents
- URL: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- Type: research group

Notes:
- Capability evals should start at a low pass rate. Regression evals should sit near 100% and catch backsliding. The article says capability evals with high pass rates can graduate into a regression suite that is run continuously. That is a team practice, not a runner that moves a case by itself.
- Scoring for a task can be weighted (combined grader scores must hit a threshold), binary (all graders must pass), or a hybrid.
- pass@k is the chance of at least one success in k trials. pass^k is the chance that all k trials succeed. The article's example is (0.75)^3 ≈ 42%. At k=1 the two match; at k=10 they move apart. This power formula is not the combinatorial estimator in E05.
- Inter-annotator agreement is listed as a human grading method used to calibrate model graders. The article also says a good task is one where two experts would give the same pass/fail verdict. It does not describe a harness that fails a run when agreement is low.
- SWE-bench Verified is described as grading a solution only if it fixes the failing tests without breaking existing ones. That is one verdict with two conditions, not two published scores.
- The fetched article does not describe a holdout split, a flaky quarantine, or execution order by historical stability.

## Claim E09

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: Braintrust trials and experiment comparison
- URL: https://docs.braintrust.dev/evaluate/advanced-evaluations
- Type: official docs

Notes:
- `trialCount` runs each input many times. Braintrust aggregates trials that share an `input`. A row may override the count, so a harder input can run more trials than a stable one. The default when unset is one trial. The page frames this as measuring variance, not as pass^k.
- Comparison (https://docs.braintrust.dev/evaluate/compare-experiments) aligns cases on `input` against a baseline experiment and marks improvements and regressions. The UI can sort or filter to regressions. If no baseline is set, the most recent experiment on the same git branch is used. This "regression" is a score that fell versus a baseline, not a separate suite held near 100%.
- CI (https://docs.braintrust.dev/evaluate/run-in-ci): `fail_on_regression: true` fails the step when `bt eval` reports any score regression. An example allows up to five score regressions before exiting 1. Score filters do not limit that check. Metric regressions are a separate output. Interpret-results (https://docs.braintrust.dev/evaluate/interpret-results) treats duration, tokens, and estimated cost as metrics beside scores.

## Claim E10

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: Braintrust datasets
- URL: https://docs.braintrust.dev/annotate/datasets/create
- Type: official docs

Notes:
- A person can add production traces to a dataset from the UI, mapping span input to the row input and typically the span output to `expected`. Pipelines (https://docs.braintrust.dev/annotate/datasets/pipelines) apply a SQL filter and a transform to many spans and insert rows when someone runs `bt datasets pipeline`.
- The vendor article https://www.braintrust.dev/articles/turn-llm-production-failures-into-regression-tests says to review before promoting, and to keep one-off failures out of the regression suite. Promotion is invoked. It is not a rule that a passing eval case joins a golden set on its own.
- Dataset versions can be pinned by transaction id, snapshot name, or environment (https://docs.braintrust.dev/sdks/typescript/api-reference). That keeps a run on a fixed case list. It is not a canary split.

## Claim E11

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: Bazel test flakiness, tags, and size
- URL: https://bazel.build/docs/user-manual
- Type: official docs

Notes:
- `--flaky_test_attempts` retries a failed test. A later success is reported `FLAKY` and counts as passed for the exit code. The default is one attempt, or three when the rule sets `flaky`. The cap is 10 attempts.
- The rule attribute (https://bazel.build/versions/8.4.2/reference/be/common-definitions) says `flaky = True` runs the test up to three times and fails only if every attempt fails, and that using the attribute is generally discouraged because tests should pass reliably.
- `--test_tag_filters=-flaky` runs tests that are not tagged `flaky`. Those tagged tests are left out of the run. That is exclusion, not a quarantine that still executes and withholds the result from the pass rate.
- `--test_size_filters` and `--test_timeout_filters` select tests by declared size (`small`, `medium`, `large`, `enormous`) or timeout. That is a cost-class filter for expensive suites. It is not information-gain ordering.
- `--runs_per_test` repeats tests. With `--runs_per_test_detects_flakes`, a shard that both passes and fails is marked flaky. Without the flag, any failing run fails the target.

## Claim E12

Date: 2026-12-13
Status: supports
Confidence: high

Source:
- Label: pytest xfail
- URL: https://docs.pytest.org/en/stable/how-to/skipping.html
- Type: official docs

Notes:
- `pytest.mark.xfail` expects a failure, for example a feature not yet implemented or a bug not yet fixed. The test still runs. An expected failure is `XFAIL` and does not fail the suite. An unexpected pass is `XPASS`.
- By default `XPASS` does not fail the suite. `strict=True`, or the ini option `strict_xfail`, makes an unexpected pass fail the suite. `run=False` records xfail without executing. `--runxfail` ignores the mark.
- The page frames this as known failures, not as a flaky quarantine and not as a selector for expensive suites. Bazel's flaky and size flags (E11) are the citations for those two uses.

## Claim E13

Date: 2026-12-13
Status: mixed
Confidence: medium

Source:
- Label: OpenAI Evals API reference
- URL: https://developers.openai.com/api/reference/resources/evals/index.md
- Type: official docs

Notes:
- The reference says the Evals API is deprecated, scheduled to shut down on 30 November 2026, and says to migrate to promptfoo. An eval is testing criteria plus a data source. Graders include label-model, string check, and text similarity.
- The pages fetched do not document case ordering, flaky quarantine, pass^k, category weights, or automatic golden-set promotion. `sampling_params` in an example is model sampling, not a sample of cases.
- This is a negative finding limited to that reference. The older `openai/simple-evals` HumanEval script was visible in search results as computing pass@k, and this note did not re-read that file, so it is not used as support.

## Claim E14

Date: 2026-12-13
Status: contradicts
Confidence: medium

Source:
- Label: pass^k formula, Anthropic article versus Inspect
- URL: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- Type: research group

Notes:
- E08's article computes pass^k as the per-trial rate to the power k.
- E05's Inspect reducer computes pass^k as `C(correct, k) / C(total, k)` and cites the tau-bench PDF. Both call the quantity the probability that all k trials succeed. The formulas are not the same. This note did not re-read https://arxiv.org/pdf/2406.12045 to see which one that paper specifies.
- They agree that pass@k and pass^k answer different product questions, and that a single trial cannot tell them apart.

## Claim E15

Date: 2026-12-13
Status: mixed
Confidence: medium

Source:
- Label: pages read for quarantine, information-gain order, canary, and agreement gates
- URL: https://www.promptfoo.dev/docs/usage/command-line/
- Type: official docs

Notes:
- The promptfoo CLI and assertion docs (E01, E02), Claude plugin evals (E04), Inspect metrics, options, datasets, and early stopping (E05, E06), the optstop README (E07), the Anthropic article (E08), and the Braintrust eval and dataset docs (E09, E10) do not describe a flaky quarantine, an information-gain or cost-weighted execution order, a runner-managed canary or holdout, or a gate that fails the command when judge agreement is low.
- Blog checklists that recommend those practices were not used. They name no system's spec.
- Absence is limited to the pages fetched on 2026-12-13. LangSmith was not reviewed. A feature living on an unfetched page would not show up here.
