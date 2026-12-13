# Eval system priority

## Last updated

December 2026

## Question

What do other agent and LLM eval runners do about ordering, weighting, scoring, gating, sampling, and flakiness of eval cases, and which of those documented ideas are not already in the settled plan (category weights, a fails mark, weight-band phases, load-bearing then stability order, and budgeted spot checks on lighter phases only)?

## Verdict

The runners that document this do not share one policy. Repeating a case shows up in more than one primary source, and `skill test` already does it: each case runs `runs` times and passes when `threshold` of them pass. promptfoo's `--repeat`, Claude plugin eval's default of three runs, Braintrust's `trialCount`, and Inspect's epochs are that same mechanism. Claude and Braintrust then take a mean, which the plan does not substitute for the threshold. Inspect also reduces epochs with `pass_at_{k}` and `pass_k_{k}`, and Anthropic's agent-eval article defines the same two quantities. Reporting those two is not in the plan. A second number beside the pass bit is: promptfoo and Claude weight graders inside a case, promptfoo can record a named metric at weight 0, Braintrust keeps duration, tokens, and cost off the score and compares scores with a baseline experiment, and Claude reports a with-plugin minus without-plugin delta that never changes the exit code. Anthropic's article goes further and describes two suites, a capability suite that should start low and a regression suite that should sit near 100%, with saturated capability tasks graduating into the regression suite by a team decision. Statistical stopping is the third: Inspect lets a task skip later samples or epochs, and the optstop package stops when a credible-interval width is under a target (0.05 by default). That is not the plan's budgeted sample.

The plan's own shape is only partly echoed. Inspect can report accuracy per metadata category and, with `all="groups"`, average those category rates so each category counts once. It does not take unequal weights such as 5, 5, 3, 2, and 1. pytest's `xfail` runs a known failure, keeps it out of the failing result, and leaves the suite green unless `strict=True`, in which case an unexpected pass fails the suite. The plan's fails mark stays out of the pass rate and exits 0. A mark the runs have outgrown exits 1 (`fixed?`), which is the strict unexpected pass. Claude's cost ceiling stops in case order, exits 2, writes `partial: true`, and tells you to leave that document out of trend charts. The plan's spot check is also a partial result that is not saved as the expected result. Claude does not force every load-bearing case into the partial run, and it does not exempt a heavy phase. promptfoo's seeded `--filter-sample` is the other way around: the sample is an ordinary eval result.

What these sources do not document is the plan's execution order (load-bearing, then stability on this harness and model, then category, then file order), a flaky quarantine, information-gain or cost-weighted ordering, a gate on judge agreement, a runner-managed canary, or automatic promotion into a golden set. Bazel is the classic runner that actually marks nondeterminism and expense, and it does something else: a `flaky` test is retried and a later pass counts as a pass, which Bazel discourages, and `--test_tag_filters=-flaky` drops tagged tests from the run. `--test_size_filters` selects by a declared size class. Braintrust promotion is a person or a pipeline command copying production traces into a dataset, not a passing case joining a golden set by itself.

## Reference material

| Idea | System | Already in the plan |
| --- | --- | --- |
| Repeat each case, then take the mean | promptfoo `--repeat`; Claude plugin eval, 3 runs by default; Braintrust `trialCount` | Partly. `skill test` already repeats each case (`runs`, `threshold`). The plan does not replace that with a mean, and it does not report pass@k or pass^k. |
| pass@k and pass^k | Inspect reducers; Anthropic agent-eval article. The formulas for pass^k differ (E14). | No |
| Weight graders inside one case | promptfoo assertion `weight`; Claude grader `weight`. Suite score then averages cases equally. | No. The plan weighs categories of cases. |
| One rate per category, then average the categories | Inspect `grouped(..., all="groups")`, unweighted | Partly. Cases inside a category count equally. The plan then applies unequal category weights. |
| A number beside the pass bit | promptfoo named metrics, including `weight: 0`; Braintrust duration, tokens, and cost; Claude `Δ`, which does not change the exit code | No. Coverage is the plan's separate number. |
| Capability suite versus regression suite, including graduating one into the other | Anthropic article. Braintrust's "regression" is a drop versus a baseline experiment, and CI can fail on that count. | No. The plan has one weighted score. Heavy versus light is a gate, not two scores. |
| Judge votes | Claude `llm` grader passes on 2 of 3 votes. Inspect can compute Krippendorff's α. Anthropic lists human agreement as calibration. | No agreement gate. |
| Seeded random sample as a normal result | promptfoo `--filter-sample` and `--filter-sample-seed` | No. A spot check is partial and is not saved as the expected result. |
| Stop in case order when a cost ceiling is hit, and mark the run partial | Claude `--max-cost-usd`, exit 2, `partial: true`, leave it out of trend charts | Partly. The plan's spot check is partial. It is per lighter phase, always includes load-bearing cases, and never samples the heavy phase. |
| Stop further trials when the interval is narrow | Inspect `early_stopping`; optstop CI-width targets | No |
| Known failure stays out of the suite result | pytest `xfail`. An unexpected pass fails the suite only when `strict=True`. | Partly. The fails mark stays out of the pass rate and exits 0. A mark the runs have outgrown exits 1 (`fixed?`), which is strict xfail. |
| Retry a flaky test and count a later pass as a pass | Bazel `flaky` attribute and `--flaky_test_attempts`. The docs discourage the attribute. | No |
| Drop tests tagged flaky from the run | Bazel `--test_tag_filters=-flaky` | No |
| Select by declared size or timeout | Bazel `--test_size_filters`, `--test_timeout_filters` | No. Phases are importance bands. |
| Rerun only the previous failures | promptfoo `--filter-failing` | No. Stability changes order inside a phase. It does not drop the other cases. |
| Copy production traces into a dataset | Braintrust UI and `DatasetPipeline`, when a person or a command runs it | No automatic promotion |
| Order by load-bearing, then historical stability | Not in the docs read | The plan has this. These systems do not document it. |
| Flaky quarantine, information-gain order, runner-managed canary | Not in the docs read (E15) | No |

## Confidence

Medium. The mechanisms above are quoted from official docs, the Anthropic article, the optstop README, and Bazel and pytest docs, fetched in December 2026. The gaps are only as strong as those pages. LangSmith was not reviewed. OpenAI's Evals API reference says that API shuts down on 30 November 2026 and points to promptfoo; it was not a source for scheduling.

## Strongest support

- promptfoo's assertion page and CLI: weights and a threshold inside a case, a suite pass-rate gate defaulting to 100% (exit 100), repeats, a seeded random sample that is a normal eval, and a filter that reruns previous failures. https://www.promptfoo.dev/docs/configuration/expected-outputs/ and https://www.promptfoo.dev/docs/usage/command-line/
- Claude plugin evals: three runs, grader weights, mean of cases, threshold gate, delta that does not gate, 2-of-3 judge votes, and a cost ceiling that writes a partial result. https://code.claude.com/docs/en/plugin-evals
- Inspect metrics plus the Anthropic article: pass@k, pass^k, per-category rates, and separate capability and regression suites. https://inspect.aisi.org.uk/metrics.html and https://www.anthropic.com/research/demystifying-evals-for-ai-agents
- Inspect early stopping and the optstop README: stop when the credible interval is narrow enough, and do not trust item order while you do it. https://inspect.aisi.org.uk/early-stopping.html and https://github.com/UKGovernmentBEIS/optstop
- Bazel and pytest, for the classic runner: retry-and-count-as-pass, tag exclusion, size filters, and xfail with an optional strict unexpected pass. https://bazel.build/docs/user-manual and https://docs.pytest.org/en/stable/how-to/skipping.html

## Strongest counterevidence

- pass^k is not one formula. Anthropic's article uses the per-trial rate to the power k, for example (0.75)^3. Inspect uses `C(correct, k) / C(total, k)` and cites https://arxiv.org/pdf/2406.12045. Both names describe the probability that every trial succeeds (E14).
- "Regression" is not one gate. Anthropic wants a separate suite near 100%. Braintrust fails CI when scores drop against a baseline experiment. Claude reports a with-versus-without delta and does not let it change the exit code. The plan's heavy-phase gate is a third arrangement, and none of these pages describe it.
- A sample is not one kind of result. promptfoo's `--filter-sample` is a normal eval. Claude's cost-truncated run is partial and is kept out of trend charts.
- A bad or flaky case is not one policy. pytest xfail keeps the suite green and can fail it on an unexpected pass. Bazel retries and counts a later pass as a pass, or drops the tagged test from the run. The plan excludes a known failure from the pass rate and does not stop the phase. These are different.

## Not supported

- A flaky quarantine in promptfoo, Claude plugin eval, Inspect, optstop, or Braintrust. Blog checklists describe one. They are not a system's spec, so they are not a finding.
- Information-gain or cost-weighted execution order. Inspect's early-stopping page names "samples near the capability boundary" as a reason to write a stopping class. The shipped optstop rule is interval width, in dataframe order, with a shuffle to avoid bias.
- A gate that fails the command when judges disagree. Claude's 2-of-3 rule decides one grader. Inspect's alpha is a metric. Anthropic treats expert agreement as a property of a good task and as calibration for model graders.
- A canary or holdout that the runner holds back. Inspect can load a Hugging Face split you name, and it can shuffle and limit. That split belongs to the dataset.
- Automatic promotion of a passing case into a golden set. Anthropic's graduation is a team practice. Braintrust copies traces when a person or a pipeline command does it.
- The claim that the plan's load-bearing-then-stability order is a common runner feature. It was not in the pages read. Braintrust can sort a finished report by regressions. That is display order.

## Thin evidence

- Whether optstop is used on a published suite. The README and Inspect's page document the hook and the defaults. They do not report a production run.
- LangSmith. This pass used Braintrust for the platform angle and did not open LangSmith's docs.
- OpenAI's hosted evals, beyond the deprecation notice and the grader list in the API reference. `openai/simple-evals` appeared in search as computing pass@k; that file was not re-read, so it is not evidence here.
- Mutation testing and coverage-guided selection. No eval runner in this pass uses them. Bazel's size and timeout filters are the cited cost-class mechanism, and they are declared classes, not coverage.
- promptfoo's CI guide mentions `--fail-on-error` in a search snippet. The command-line reference fetched the same day does not list that flag. The exit-100 behavior from the command-line page is the one used here.

## Recheck triggers

- A LangSmith, Harbor, or SWE-bench document that specifies a holdout, a quarantine, or two standing scores for capability and regression.
- A new promptfoo, Claude plugin eval, or Inspect release that adds case-level category weights, stability ordering, or a partial spot-check mode.
- A reading of the tau-bench paper (https://arxiv.org/pdf/2406.12045) that settles which pass^k estimator Inspect implemented.
- optstop, or the Pilditch paper it cites, reporting results on a named agent suite rather than on the algorithm.
