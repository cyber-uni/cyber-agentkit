# cyber-agentkit reference defaults

> Write a folder's bundled default copies: each reference its text loads, such as a skill's, copied from its plugin's canonical reference to references/<name>.default.md with `default` taken out of `extends`, or a data reference byte for byte to references/<name>.default.<ext> with its metadata file as <name>.default.meta.md, since an installed copy gets only its own folder. Reports orphan copies, which it never deletes. With --check, writes nothing and fails when a copy is missing, stale, misnamed, or no longer loaded.

Write a folder's bundled default copies: each reference its text loads, such as a skill's, copied from its plugin's canonical reference to references/<name>.default.md with `default` taken out of `extends`, or a data reference byte for byte to references/<name>.default.<ext> with its metadata file as <name>.default.meta.md, since an installed copy gets only its own folder. Reports orphan copies, which it never deletes. With --check, writes nothing and fails when a copy is missing, stale, misnamed, or no longer loaded.

## Synopsis

```text
cyber-agentkit reference defaults <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The folder that loads references, such as a skill folder. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--plugin` | string | no | The plugin's folder, when the folder has no plugin manifest at or above it. |
| `--check` | boolean | no | Write nothing; fail when any copy is out of date. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1002/packages/cyber-agentkit/cli/).