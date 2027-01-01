# cyber-agentkit dependency

> Examine the plugins a plugin declares it needs: `doctor` reports whether each is installed and enabled on the running harness, and the steps that make the plugin ready. Never installs anything.

Examine the plugins a plugin declares it needs: `doctor` reports whether each is installed and enabled on the running harness, and the steps that make the plugin ready. Never installs anything.

## Synopsis

```text
cyber-agentkit dependency <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`doctor`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1014/packages/cyber-agentkit/cli/dependency-doctor/) | Examine whether a plugin's dependencies are ready on the running harness: each dependency the plugin declares with its state (enabled, installed, disabled, missing, or unknown), every problem with its code, and the steps to run, in order. A bare name matches only in the declaring plugin's marketplace, the one it is installed from; when that is not known, it is unknown. Changes nothing: it never installs, enables, or removes a plugin. Exits 0 whenever it answers, with each problem as a status in the result; exits 1 when no single harness is detected and none is given. |