# cyber-agentkit skill accept

> Write the entry of each case a saved test result finished to its `evals/expected.json`, without running the test or spending anything, and leave every other case's entry as it was. It reads the newest saved result, or with `--case` the newest one that ran that case and writes that case only, and names the result file it used. `--result <file>` reads that saved result instead of searching. A result the usage limit stopped writes no entry for a case with a run at the limit; an entry of a case the evals no longer hold is dropped. A case with no entry yet that failed gets none unless `--allow-failing` is given. The expected result an accept changes moves to `evals/accepted/`, which keeps the 3 newest. Fails when there is no saved result, when it finished no case, or when every case it finished failed with no entry yet and `--allow-failing` is not given.

Write the entry of each case a saved test result finished to its `evals/expected.json`, without running the test or spending anything, and leave every other case's entry as it was. It reads the newest saved result, or with `--case` the newest one that ran that case and writes that case only, and names the result file it used. `--result <file>` reads that saved result instead of searching. A result the usage limit stopped writes no entry for a case with a run at the limit; an entry of a case the evals no longer hold is dropped. A case with no entry yet that failed gets none unless `--allow-failing` is given. The expected result an accept changes moves to `evals/accepted/`, which keeps the 3 newest. Fails when there is no saved result, when it finished no case, or when every case it finished failed with no entry yet and `--allow-failing` is not given.

## Synopsis

```text
cyber-agentkit skill accept <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--allow-failing` | boolean | no | Also write the entry of a case that has none yet and failed, so its failing result becomes the expected result later runs compare with. Without it such a case gets no entry, and the accept warns which. |
| `--case` | string | no | Write the entry of this case from the newest saved result that ran it. With --result, that file must have run the case. |
| `--result` | string | no | Read this saved result file instead of searching. A path, or a file name in the skill's results folder. |
| `--root` | string | no | The repository root the result was saved under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1012/packages/cyber-agentkit/cli/).