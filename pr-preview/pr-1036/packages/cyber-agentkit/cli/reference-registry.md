# cyber-agentkit reference registry

> Look up, add, change, and remove entries of the public registry: reference interfaces and the systems with capability references. `search`, `list`, and `show` only read; `add`, `update`, and `remove` open a pull request or an issue only when confirmed.

Look up, add, change, and remove entries of the public registry: reference interfaces and the systems with capability references. `search`, `list`, and `show` only read; `add`, `update`, and `remove` open a pull request or an issue only when confirmed.

## Synopsis

```text
cyber-agentkit reference registry <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`search`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/reference-registry-search/) | Find registry entries, of every kind, by name, description, tag, plugin, or blueprint, best match first. Read-only. |
| [`list`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/reference-registry-list/) | List every registry entry, of every kind, optionally filtered by kind, tag, status, or plugin. Read-only. |
| [`show`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/reference-registry-show/) | Show one registry entry in full. A name ending `.capabilities` is a system; a bare name is an interface or a system. Exits with code `registry-entry-not-found` when none matches, with the near ones. Read-only. |
| [`add`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/reference-registry-add/) | Record a reference interface, or a system's capability reference (`<system>.capabilities`), in the public registry so others can find it: look the name up first, stop on the same name or show near matches, then open a pull request or an issue only when confirmed. Optional; using either never needs it. |
| [`update`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/reference-registry-update/) | Change an entry in the public registry: its description, status, plugins, blueprints, or tags, or replace it with a prepared file. Shows each change and opens a pull request or an issue only when confirmed. |
| [`remove`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1036/packages/cyber-agentkit/cli/reference-registry-remove/) | Delete an entry from the public registry, or with `--plugin` or `--blueprint`, take one plugin or blueprint out of it. Shows what goes and opens a pull request or an issue only when confirmed. |