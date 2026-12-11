# cyber-agentkit skill accept

> Write the entry of each case the skill's last saved test result finished to its `evals/expected.json`, without running the test or spending anything, and leave every other case's entry as it was. A result of some cases (`--case`) writes theirs only; one the usage limit stopped writes no entry for a case with a run at the limit; an entry of a case the evals no longer hold is dropped. A case with no entry yet that failed gets none unless `--allow-failing` is given. The expected result an accept changes moves to `evals/accepted/`, which keeps the 3 newest. Fails when there is no saved result, when it finished no case, or when every case it finished failed with no entry yet and `--allow-failing` is not given.

Write the entry of each case the skill's last saved test result finished to its `evals/expected.json`, without running the test or spending anything, and leave every other case's entry as it was. A result of some cases (`--case`) writes theirs only; one the usage limit stopped writes no entry for a case with a run at the limit; an entry of a case the evals no longer hold is dropped. A case with no entry yet that failed gets none unless `--allow-failing` is given. The expected result an accept changes moves to `evals/accepted/`, which keeps the 3 newest. Fails when there is no saved result, when it finished no case, or when every case it finished failed with no entry yet and `--allow-failing` is not given.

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
| `--root` | string | no | The repository root the result was saved under. Defaults to the nearest folder holding `.git`. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).