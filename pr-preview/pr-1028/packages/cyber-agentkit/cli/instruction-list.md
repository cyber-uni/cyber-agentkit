# cyber-agentkit instruction list

> List the instructions `instruction install` added: each name, as a hook or a section, for which harness, at which scope, and from which version, marking one older than this version. It writes nothing.

List the instructions `instruction install` added: each name, as a hook or a section, for which harness, at which scope, and from which version, marking one older than this version. It writes nothing.

## Synopsis

```text
cyber-agentkit instruction list [options]
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--scope` | string | no | `project` or `user`. Without it, both. |
| `--harness` | string | no | One harness, or `all` (default). |
| `--root` | string | no | The project folder. Defaults to the nearest folder at or above this one that holds `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1028/packages/cyber-agentkit/cli/).