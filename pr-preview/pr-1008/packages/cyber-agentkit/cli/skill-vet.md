# cyber-agentkit skill vet

> Vet a third-party skill before installing it: check its source out (or copy a local folder) to a temporary folder, run every Security check on each skill in it, read who publishes it, whether it is maintained, its license, and its skills.sh install count, and remove the folder. Runs nothing from the source. Trusted sources come from the `skill-design.vet.trusted-sources` reference, merged across its tiers, and `--trust`. Exits 1 when the install is blocked: a critical Security check fails, or a warning one does and no trusted entry covers the source.

Vet a third-party skill before installing it: check its source out (or copy a local folder) to a temporary folder, run every Security check on each skill in it, read who publishes it, whether it is maintained, its license, and its skills.sh install count, and remove the folder. Runs nothing from the source. Trusted sources come from the `skill-design.vet.trusted-sources` reference, merged across its tiers, and `--trust`. Exits 1 when the install is blocked: a critical Security check fails, or a warning one does and no trusted entry covers the source.

## Synopsis

```text
cyber-agentkit skill vet <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `source` | string | yes | The source: `owner/repo`, `owner/repo/<path>`, a GitHub URL (with `/tree/<ref>/<path>`), an `https://` git URL, or a local folder written as a path (`./skills/x`, `/abs/path`, `~/x`). |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--ref` | string | no | The branch or tag to check out. Defaults to the default branch. |
| `--path` | string | no | The folder inside the repository holding the skill, or several. Defaults to the whole repository. |
| `--trust` | string[] | no | A source to trust for this run, on top of the `skill-design.vet.trusted-sources` reference: `owner/repo`, `owner/*`, an `https://` git URL, an absolute folder, or a `{ source: github, repo: owner/repo, ref: v1 }` mapping. It matches exactly, ref and path included; repeat it for more. |
| `--root` | string | no | The repository root whose references choose the Security aspect. Defaults to the nearest folder at or above the current directory holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1008/packages/cyber-agentkit/cli/).