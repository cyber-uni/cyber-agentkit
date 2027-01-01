# cyber-agentkit skill attest

> Record that a `## Done when` criterion or an eval case passed in the skill's real use, where the link shows, instead of in a run. Writes it to the `attested` list of `evals/expected.json` with the link, the time, and a fingerprint of SKILL.md and its references, and keeps any run result there. Runs nothing. Only the skill's author attests a pass; an agent never records one on its own judgment.

Record that a `## Done when` criterion or an eval case passed in the skill's real use, where the link shows, instead of in a run. Writes it to the `attested` list of `evals/expected.json` with the link, the time, and a fingerprint of SKILL.md and its references, and keeps any run result there. Runs nothing. Only the skill's author attests a pass; an agent never records one on its own judgment.

## Synopsis

```text
cyber-agentkit skill attest <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `folder` | string | yes | The skill folder, holding its SKILL.md. |
| `target` | string | yes | The criterion that passed, such as `C3`, or the ID of the case that passed. |
| `url` | string | yes | The link to where it passed, such as a merge request thread or a pipeline: an http or https URL. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--note` | string | no | What happened there, in a sentence. |
| `--by` | string | no | Who saw it pass. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1015/packages/cyber-agentkit/cli/).