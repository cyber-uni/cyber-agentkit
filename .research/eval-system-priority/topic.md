# Eval system priority (December 2026)

## Question

What do other agent and LLM eval runners do about ordering, weighting, scoring, gating, sampling, and flakiness of eval cases, and which of those documented ideas are not already in the settled cyber-agentkit plan (category weights, fails marks, weight-band phases, stability-then-load-bearing order, and budgeted spot checks on lighter phases only)?

## Scope

In scope: public docs, maintainer posts, papers, or a project's own spec for agent and LLM eval runners. Required angles: promptfoo; Anthropic skill or plugin evals and Inspect; one of Braintrust, LangSmith, or OpenAI Evals (this pass used Braintrust, and checked the OpenAI Evals API reference only for what it no longer covers); a classic test-runner idea only where a named system uses it for nondeterministic or expensive suites and the use is citable (Bazel for flaky retries, flaky-tag exclusion, and size filters; pytest xfail for known failures, which the pytest page frames as unimplemented features and unfixed bugs rather than as flaky or expensive suites).

Out of scope: inventing a feature a system does not document; blog opinions with no system behind them; recommending adoption; implementing, committing, filing issues, or writing ADRs. The settled plan is the baseline for "already decided" versus "new".

Settled plan (baseline, not a finding):

- One category field per case: corpus (weight 5), acceptance (5), trigger (3), unit (2), edge (1). A category is weighed once; cases inside it count equally. Score is the weighted mean of category pass rates for one harness and one model. Coverage is separate.
- `guard` is a mark, not a category. Known failures (`fails`) do not enter the pass rate, do not stop a phase, and exit 0.
- Phases are weight bands. Corpus and acceptance run first; an unmarked failure there stops the run. Lighter phases continue through failures and do not fail the command. Exit follows the heavy phase.
- Inside a phase, order is load-bearing first, then stability from saved history on this harness and model (always pass or always fail, then thin history, then mixed), then corpus before acceptance, then file order.
- Spot check is per lighter phase only: every load-bearing case in that phase, plus a sample of the rest paid for by the remaining budget. The heavy phase is never sampled. A spot check is a partial result and is not saved as the expected result.

No `_sources/` registry exists under the cyber-agentkit research root. This draft does not add one and does not edit that repo.

## Source angles

- promptfoo: assertion weight, thresholds, repeats, filters, sampling, and exit behavior.
- Anthropic Claude plugin evals, the Anthropic agent-eval article, and UK AISI Inspect plus optstop: epochs, reducers, agreement, sampling limits, and early stop.
- Braintrust: trials, scores versus metrics, regression against a baseline, and dataset promotion. OpenAI's Evals API reference was checked only as a deprecation notice.
- Bazel, for flaky retries, tag exclusion, and size filters on nondeterministic and expensive suites, with pytest xfail as the known-failure analogue.

## Findings

### Weight sits inside the case, or on a group of cases, and those are different layers

promptfoo's test score is a weighted average of assertion scores. A test-level threshold can override individual verdicts. `weight: 0` forces that assertion to pass, drops it from the aggregate, and still records a named metric (E01). Claude plugin eval does the same one level up: a run score is the weighted fraction of graders that passed, the case score is the mean of runs, and the suite score is the mean of case scores, so cases count equally (E04). Inspect can group accuracy by a metadata key. The default aggregate follows the samples, so a larger group dominates. `all="groups"` averages the group rates instead, with no numeric weights (E05). The plan weighs categories once, with unequal weights, and does not weigh graders inside a case.

### Repeats are common; pass^k is a second reduction, and the formula is not settled

promptfoo, Claude, Braintrust, and Inspect all repeat a case (E02, E03, E04, E05, E09). Claude and Braintrust reduce by a mean, and Braintrust lets one row ask for more trials than another. Inspect adds `pass_at_{k}` and `pass_k_{k}`. Anthropic's article defines both quantities and says they diverge as k grows (E08). Inspect's pass^k is the combinatorial estimator; the article's example is the per-trial rate raised to k (E14). `skill test` already repeats a case (`runs` and `threshold`). The plan does not report pass@k or pass^k, and it does not replace the threshold with a mean. Its stability order uses saved history. That is not a pass^k score.

### Gates differ, and none of them is a heavy phase that stops the run

promptfoo exits 100 if any test fails or the pass rate is under a percentage that defaults to 100 (E02). Claude exits 1 if any case is under `--threshold`, default 1.0, and the with-minus-without delta never changes that (E04). Braintrust can fail CI on any score regression against a baseline, or on a count you choose, and it does not apply that check to duration or cost (E09). Anthropic describes two suites with different target pass rates, and says people graduate a saturated capability suite into the regression suite (E08). The plan's "unmarked heavy failure stops the run; lighter phases do not fail the command" is not in these pages.

### Sampling is either a normal subset or a partial stop, not a load-bearing spot check

promptfoo `--filter-sample` with a seed is a random subset and a normal eval. `--filter-range` shards by index. `--filter-failing` reruns an earlier failure set. Resume refuses to reorder (E02). Claude spends a cost ceiling in case order, finishes runs already started, exits 2, and marks the file partial, with an instruction to keep it out of trend charts (E04). Inspect limits, shuffles, or loads a named dataset split (E06). optstop stops when item and group credible intervals are narrow enough, and it warns that dataframe order biases that stop unless you shuffle (E07). The plan's spot check, limited to lighter phases and required to include every load-bearing case, is not these mechanisms. The partial-result rule is the part Claude already states.

### Known failures and flaky tests are handled by exclusion, expected-fail, or retry

pytest `xfail` runs the test, lists an expected failure apart from the pass rate, and does not fail the suite. `strict=True` fails the suite on an unexpected pass (E12). Bazel retries a test marked `flaky` and counts a later pass as a pass, and the attribute docs discourage that. `--test_tag_filters=-flaky` omits those tests. Size and timeout filters select expensive tests by a declared class (E11). No LLM runner page in this pass describes a quarantine that still runs a flaky case and withholds it from the score. The plan's fails mark stays out of the pass rate and exits 0, and a mark the runs have outgrown exits 1 (`fixed?`), which is strict xfail. It is not Bazel's retry.

### Promotion into a standing set is manual

Braintrust adds production traces to a dataset from the UI or a pipeline command, and a vendor article says to review first (E10). Anthropic's graduation of capability tasks into a regression suite is described as something teams do (E08). Claude's `plugin eval init` proposes cases from a conversation. None of these move a case because it passed.

### Agreement is a grader rule or a metric, not a suite gate

Claude's `llm` grader passes on at least two of three judge votes (E04). Inspect can compute Krippendorff's α across judges (E05). Anthropic lists inter-annotator agreement as human calibration and says two experts should reach the same verdict on a good task (E08). None of those pages fail the command when agreement is low.

## Contradictions

- pass^k formula: Anthropic's article uses p^k. Inspect uses `C(correct, k) / C(total, k)` and cites tau-bench. The quantity's name matches. The estimator was not reconciled here (E14).
- What a regression gate is: a separate near-100% suite (Anthropic), a drop versus a baseline experiment (Braintrust), or a reported delta that does not affect exit (Claude). These are not the same control.
- What a sample counts as: promptfoo's filtered sample is a normal result. Claude's cost-truncated run is partial and should not be charted.
- What to do with a flaky or known-bad case: pytest can keep the suite green or fail it on an unexpected pass; Bazel can retry-and-pass or drop the tag; the plan excludes the case from the rate and does not stop the phase.

## Open questions

- Q1. Does LangSmith document trial aggregation, a regression gate, or dataset promotion that conflicts with Braintrust?
- Q2. Does any current Harbor or SWE-bench spec publish fail-to-pass and pass-to-pass as two scores, rather than the single verdict Anthropic describes?
- Q3. Which pass^k estimator does the tau-bench paper specify, and does Inspect match it?
- Q4. Has optstop been used on a named public agent suite, or only described as a package?
- Q5. Does promptfoo's CI guide's `--fail-on-error` exist, given that the command-line reference fetched the same day does not list it?
- Q6. Does any runner page not fetched here document a canary split or a flaky quarantine as a product feature?

## Sources consulted

- promptfoo assertions: https://www.promptfoo.dev/docs/configuration/expected-outputs/
- promptfoo test cases: https://www.promptfoo.dev/docs/configuration/test-cases/
- promptfoo command line: https://www.promptfoo.dev/docs/usage/command-line/
- promptfoo configuration reference: https://www.promptfoo.dev/docs/configuration/reference/
- Claude Code plugin evals: https://code.claude.com/docs/en/plugin-evals
- Inspect metrics: https://inspect.aisi.org.uk/metrics.html
- Inspect scorer reference: https://inspect.aisi.org.uk/reference/inspect_ai.scorer.html
- Inspect early stopping: https://inspect.aisi.org.uk/early-stopping.html
- Inspect datasets: https://inspect.aisi.org.uk/datasets.html
- Inspect options: https://inspect.aisi.org.uk/options.html
- optstop: https://github.com/UKGovernmentBEIS/optstop
- Anthropic, Demystifying evals for AI agents: https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- Braintrust advanced evals: https://docs.braintrust.dev/evaluate/advanced-evaluations
- Braintrust compare experiments: https://docs.braintrust.dev/evaluate/compare-experiments
- Braintrust CI: https://docs.braintrust.dev/evaluate/run-in-ci
- Braintrust interpret results: https://docs.braintrust.dev/evaluate/interpret-results
- Braintrust create datasets: https://docs.braintrust.dev/annotate/datasets/create
- Braintrust dataset pipelines: https://docs.braintrust.dev/annotate/datasets/pipelines
- Braintrust article on promoting failures: https://www.braintrust.dev/articles/turn-llm-production-failures-into-regression-tests
- Bazel user manual: https://bazel.build/docs/user-manual
- Bazel test attributes: https://bazel.build/versions/8.4.2/reference/be/common-definitions
- pytest xfail: https://docs.pytest.org/en/stable/how-to/skipping.html
- OpenAI Evals API reference: https://developers.openai.com/api/reference/resources/evals/index.md
