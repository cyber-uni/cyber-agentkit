---
tests:
  - exec.command.test.ts
metadata:
  ail: "0.1"
---

# Running a package from any harness's install

## Intent

A skill cannot rely on a package's command being on `PATH`. This runs `<pkg>@<range>` from a copy the machine already has, in `node_modules`, in npm's global folder, or as a plugin of any harness, and through `npx` when there is none.

## Criteria

- **E1** (derived) the first installed copy whose own `package.json` version satisfies the range runs: from `node_modules` at or above the folder, then npm's global folder, then the plugins of every harness.
  <!-- ail from: https://github.com/cyber-uni/cyber-agentkit/issues/757 -->
- **E2** (assumed) every harness's installs are read, the running harness's first, and a harness whose installs are unsupported or cannot be read gives none.
- **E3** (assumed) a copy that cannot be used, such as a prerelease the range does not name, an unreadable `package.json`, or a missing command file, is passed over.
- **E4** (assumed) with no match, `npx` runs the package as the caller named it, and never stops to ask.
- **E5** (derived) a local-only call with no match exits 127 and makes no registry request.
  <!-- ail from: https://github.com/cyber-uni/cyber-agentkit/issues/757 -->
- **E6** (assumed) a package that does not say which command to run is refused, and nothing runs.
- **E7** (assumed) the command gets its arguments unchanged with no shell in between, the caller's stdio, and the signals sent to the caller; the caller gets its exit code.
- **E8** (assumed) stdout carries nothing but the command's own output.

## Decision graph

```mermaid
flowchart TD
  A[a call names a package] --> D{what holds}
  D -->|"E1: a copy satisfies the range"| O1([the first one in order runs])
  D -->|"E2: plugins are searched"| O2([every harness's are read, the running one's first])
  D -->|"E3: a copy cannot be used"| O3([the search goes on])
  D -->|"E4: nothing matches"| O4([npx runs it])
  D -->|"E5: nothing matches a local-only call"| O5([exit 127])
  D -->|"E6: the command is ambiguous"| O6([refused])
  D -->|"E7: a command runs"| O7([it is as if called directly])
  D -->|"E8: exec has something to say"| O8([it goes to stderr])
```
