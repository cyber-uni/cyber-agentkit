# cyber-agentkit dependency doctor

> Examine whether a plugin's dependencies are ready on the running harness: each dependency the plugin declares with its state (enabled, installed, disabled, missing, or unknown), every problem with its code, and the steps to run, in order. A bare name matches only in the declaring plugin's marketplace, the one it is installed from; when that is not known, it is unknown. Changes nothing: it never installs, enables, or removes a plugin. Exits 0 whenever it answers, with each problem as a status in the result; exits 1 when no single harness is detected and none is given.

Examine whether a plugin's dependencies are ready on the running harness: each dependency the plugin declares with its state (enabled, installed, disabled, missing, or unknown), every problem with its code, and the steps to run, in order. A bare name matches only in the declaring plugin's marketplace, the one it is installed from; when that is not known, it is unknown. Changes nothing: it never installs, enables, or removes a plugin. Exits 0 whenever it answers, with each problem as a status in the result; exits 1 when no single harness is detected and none is given.

## Synopsis

```text
cyber-agentkit dependency doctor [options]
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--plugin` | string | no | The plugin root whose manifests declare the dependencies. Defaults to the current directory. |
| `--harness` | string | no | The harness to examine, instead of the one detected running: claude-code, cursor, grok, codex, copilot-cli, opencode, kilo, gemini-cli, qwen-code, vscode-copilot, cline, crush, openhands, augment. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1030/packages/cyber-agentkit/cli/).