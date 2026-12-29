# cyber-agentkit instruction annotate

> Set one key of a declared section's or entry's annotation in an opted-in agent instruction file, or remove it with `--remove`, leaving all other text as written. A new key goes into the language's comment, and a tool's key into that tool's own, never one into the other. Adds an annotation where the language places one when the declaration has no comment for the key, with blank lines around it as `format` writes them. Writes the file in place. The key is `depends`, `plugin`, `seal`, `from`, or another tool's, such as `sdd.state`; an id is changed with `rename` or `delete`. Fails, and writes nothing, when the file does not opt in, the address names nothing or more than one declaration, the declaration holds the key more than once, the value would not read back as given, or no place for the annotation leaves the rest of the file meaning what it did. Does not check that the value names something; `instruction check` does.

Set one key of a declared section's or entry's annotation in an opted-in agent instruction file, or remove it with `--remove`, leaving all other text as written. A new key goes into the language's comment, and a tool's key into that tool's own, never one into the other. Adds an annotation where the language places one when the declaration has no comment for the key, with blank lines around it as `format` writes them. Writes the file in place. The key is `depends`, `plugin`, `seal`, `from`, or another tool's, such as `sdd.state`; an id is changed with `rename` or `delete`. Fails, and writes nothing, when the file does not opt in, the address names nothing or more than one declaration, the declaration holds the key more than once, the value would not read back as given, or no place for the annotation leaves the rest of the file meaning what it did. Does not check that the value names something; `instruction check` does.

## Synopsis

```text
cyber-agentkit instruction annotate <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |
| `key` | string | yes | The key to set, such as `depends` or `sdd.state`. |
| `value` | string | no | The value, its items separated by commas. It takes the place of the whole value the key has. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--remove` | boolean | no | Remove the key instead of setting it. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-966/packages/cyber-agentkit/cli/).