# 0010 — One list gives each subagent role its tier and effort, with a top-tier triager

**Status:** proposed (2026-12-10). Settles the design of
[cyber-agentkit#544](https://github.com/cyber-uni/cyber-agentkit/issues/544). The design lives in the
[roles spec](../../skill-design/roles/README.md) (UC30, UC31, R202 to R214). Option labels below are the ones
the Council is asked to answer.

## Problem

The `skill` skill hands work to subagents and sets their model tier in four places: the `read` checks (`mid`), the
writer (`mid`, up one tier after two failed drafts), the eval runs, and the judge. Triage and the cause-finding step
of `fix` run in the invoking session. In one recorded session on a `mid` model, four paid rounds changed fixtures and
prompts with no triage; on a `top` model, one pass over the judge's reasoning found the cause. That is one example,
not a measurement.

## Decisions

| Question | Chosen | Rejected |
| --- | --- | --- |
| Q1 Where the roles live | O1: one reference, `skill-design.roles`, customized like `skill-design.autonomy` | O2: a table in `SKILL.md` (no tier customizes it); O3: per-command settings (the same role set twice) |
| Q2 The role set | O4: `writer`, `read-checker`, `triager`, `judge`, `runs` | O5: fold `judge` into `runs` (they differ today: `--judge` is named by the author) |
| Q3 Triager tier | O6: `top`, started as a subagent only when the session is below it | O7: always a subagent (pays twice on a `top` session); O8: always the session (the failure this fixes) |
| Q4 Effort | O9: optional per role, five names, `xhigh` accepts "extra high"; `runs` has none by default | O10: one global effort (diagnosis and checks differ); O11: effort in the writer's step-up (the issue keeps it to tier) |
| Q5 Unexpressible effort | O12: run on the tier at the harness's own effort, and say so | O13: refuse (loses the work); O14: fall back silently (hides it) |
| Q6 Step-ups | O15: only the writer, tier only; the triager, `read-checker`, `runs`, and `judge` never move | O16: step up the triager too (it starts on `top` already) |

## Why

- **The cause-finding step is where tier pays.** A strong model reading the judge's reasoning once costs less than
  repeated paid reruns on a weaker one; the other roles behaved correctly on `mid`.
- **Runs measure the skill as users meet it.** A raised tier or effort to pass a case would report a result no user
  gets, so those roles never move, and a default effort for `runs` would change what is measured.
- **Tiers, not models.** A role that named one harness's model would be wrong on every other harness.
