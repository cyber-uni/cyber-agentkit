# cyber-agentkit asset

> Manage a skill's assets/ files by path (list, show, create, update, delete), and load one by name through the tiers (load, names, where, select).

Manage a skill's assets/ files by path (list, show, create, update, delete), and load one by name through the tiers (load, names, where, select).

## Synopsis

```text
cyber-agentkit asset <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`list`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-list/) | List every file in a skill's assets/ folder with its size. |
| [`show`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-show/) | Print a text asset as written. |
| [`create`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-create/) | Add a new asset: by path in a skill from --content or --from, or, with --copy, by name in the project or user assets folder as a copy of what a plugin, the default, or another tier holds (never the managed tier). Never overwrites a file. |
| [`update`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-update/) | Replace an existing asset from --content or --from. |
| [`delete`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-delete/) | Delete an asset from a skill's source folder, and any folder it leaves empty. |
| [`load`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-load/) | Print one or more references, each composed from its contributions as their extends and merge declare. |
| [`names`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-names/) | List every reference name, one row each, with its description, and its status when not found. A pattern keeps only the names it matches exactly. |
| [`where`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-where/) | Give the project and user files a customization or a selection of a reference is written to, who each reaches, and the heading paths of the document below each. |
| [`select`](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/asset-select/) | Choose which plugin, or the skill itself, answers an asset name that several hold, by writing `<name>.select` in the project or user assets folder. |