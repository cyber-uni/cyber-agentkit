# cyber-agentkit skill doctor

> Examine whether each skill's references work as installed and configured here, for the harness running now. Lists the references the skill loads, as `reference uses` does, and checks each one as `reference check` composes it through the managed, repo, user, plugin, and default tiers; for an interface whose implementations it loads, checks the interface and each implementation. For Codex it also checks the skill's `agents/openai.yaml`. Reports, per reference, the tiers that answer it, the file on top, and each failure or warning with what to do. Changes nothing. Given no skill, examines every skill the harness loads here. When no harness is detected, says so and reads only the harness-neutral files. `--all-harnesses` checks each harness detected on this machine or declared with `harness add` instead, one report per harness. Exits 1 when a reference fails; a warning alone exits 0.

Examine whether each skill's references work as installed and configured here, for the harness running now. Lists the references the skill loads, as `reference uses` does, and checks each one as `reference check` composes it through the managed, repo, user, plugin, and default tiers; for an interface whose implementations it loads, checks the interface and each implementation. For Codex it also checks the skill's `agents/openai.yaml`. Reports, per reference, the tiers that answer it, the file on top, and each failure or warning with what to do. Changes nothing. Given no skill, examines every skill the harness loads here. When no harness is detected, says so and reads only the harness-neutral files. `--all-harnesses` checks each harness detected on this machine or declared with `harness add` instead, one report per harness. Exits 1 when a reference fails; a warning alone exits 0.

## Synopsis

```text
cyber-agentkit skill doctor [arguments] [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `skills` | string[] | no | Skill names or folders. Leave them out to examine every skill each checked harness loads here. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root whose references answer. Defaults to the nearest folder at or above the current directory holding `.git`. |
| `--all-harnesses` | boolean | no | Check against every harness detected on this machine or declared, not only the one running now: the running harness, any other whose environment signals are set, each whose command is on PATH (`claude`, `codex`, `copilot`, `cursor-agent`, `gemini`, `qwen`), and each the repo or the user declares with `harness add`. Reports per harness. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/packages/cyber-agentkit/cli/).