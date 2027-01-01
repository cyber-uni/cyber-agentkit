# cyber-agentkit exec

> Run a package's command from the copy this machine has installed: in `node_modules`, in npm's global folder, or as a plugin of any harness, whichever first satisfies the range. With none, `npx` runs it. Everything after the package goes to its command, and its output, exit code, and signals are passed through.

Run a package's command from the copy this machine has installed: in `node_modules`, in npm's global folder, or as a plugin of any harness, whichever first satisfies the range. With none, `npx` runs it. Everything after the package goes to its command, and its output, exit code, and signals are passed through.

## Synopsis

```text
cyber-agentkit exec <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `package` | string | yes | `<pkg>@<range>`, such as `cyberlegion@^2`. With no range, any installed release. A tag such as `@latest` always goes to `npx`. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--local-only` | boolean | no | Never run `npx`, so nothing is downloaded. Exits 127 when no installed copy satisfies the range. Give it before the package. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1032/packages/cyber-agentkit/cli/).