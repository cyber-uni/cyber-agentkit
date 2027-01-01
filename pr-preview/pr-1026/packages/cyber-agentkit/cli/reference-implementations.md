# cyber-agentkit reference implementations

> List the implementations of an interface a consumer can load, each with its pin, description, and unsupported and partial sections; a blueprint (`<id>.<system>` or `<id>.<system>.<solution>` of an id ending `.blueprints`) also with its system, its capability reference, and that reference's Verified entries.

List the implementations of an interface a consumer can load, each with its pin, description, and unsupported and partial sections; a blueprint (`<id>.<system>` or `<id>.<system>.<solution>` of an id ending `.blueprints`) also with its system, its capability reference, and that reference's Verified entries.

## Synopsis

```text
cyber-agentkit reference implementations <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | string | yes | Interface id, the name of its `<id>.interface` document without the suffix; or a family, `<prefix>.*`, for every interface under the prefix. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--root` | string | no | The repository root: its `.agents/references/` is the repo tier, and its `package.json` names the dependency plugins. Defaults to the nearest folder at or above the current directory holding `.git`, else the current directory. |
| `--accept` | string | no | Versions the consumer knows, comma-separated, such as 1,2. Defaults to the interface's `versions`. |
| `--trace` | boolean | no | Add each one's name, tier, and version, the interface's cardinality and accepted versions, and the ones left out with why. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/).

## Examples

List the implementations of an interface.

```sh
cyber-agentkit reference implementations scaffold.recipe
```

Each implementation comes with its pin, description, and the sections it does not support.

```text
implementations[1]:
  - pin: scaffold.recipe.typescript-lib
    tier: repo
    description: A TypeScript library.
    unsupported[1]: Verify
```