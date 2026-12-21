# cyber-agentkit instruction explain

> Explain what the sections of an opted-in agent instruction file depend on: for each section with an id, and for the file's root, what its edges read directly (an edge that does not resolve is shown with the reason), what it reaches through other sections and files, the sections that depend on it, and what a change to it would make stale, for an edit that adds, removes, or changes no id, edge, link, router row, or heading: the sections whose reach includes it and, in a skill, the eval scopes whose hashed inputs cover its text, by part, and their cases, the cases whose own definition holds the file, the cases of each skill that holds the file's skill whose scope reads its text or whose own definition holds the file, and the cases whose rubrics follow a criteria list it holds. Where a list can hold more than an edit stales, it says so. For a file in no skill, it says that the skills that load it by a reference name or hold it in a case's own files are not searched. With `--case`, print instead everything the case's scope reads, each input named as `skill test` names it and marked [whole] or [root only], each edge it walked that did not resolve, and the case's own definition. With `--format json`, give the file's model, as the published schema defines it, beside the same facts. Compares nothing with recorded results, shows no criteria, and changes no file.

Explain what the sections of an opted-in agent instruction file depend on: for each section with an id, and for the file's root, what its edges read directly (an edge that does not resolve is shown with the reason), what it reaches through other sections and files, the sections that depend on it, and what a change to it would make stale, for an edit that adds, removes, or changes no id, edge, link, router row, or heading: the sections whose reach includes it and, in a skill, the eval scopes whose hashed inputs cover its text, by part, and their cases, the cases whose own definition holds the file, the cases of each skill that holds the file's skill whose scope reads its text or whose own definition holds the file, and the cases whose rubrics follow a criteria list it holds. Where a list can hold more than an edit stales, it says so. For a file in no skill, it says that the skills that load it by a reference name or hold it in a case's own files are not searched. With `--case`, print instead everything the case's scope reads, each input named as `skill test` names it and marked [whole] or [root only], each edge it walked that did not resolve, and the case's own definition. With `--format json`, give the file's model, as the published schema defines it, beside the same facts. Compares nothing with recorded results, shows no criteria, and changes no file.

## Synopsis

```text
cyber-agentkit instruction explain <arguments> [options]
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file, such as an AGENTS.md or a file of a skill. |

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--section` | string | no | Explain one section: an address as `instruction find` takes it, an id, an id path, or its trailing part. With `--case`, say whether the case reads it. |
| `--case` | string | no | An eval case of the skill the file belongs to, or of a skill that holds that skill: print everything the case's scope reads, as `skill test` hashes it, each input marked [whole] when read whole and [root only] when read at its root only (the text before its first ## heading and the text no ## or deeper section with an id owns; `--section` tells whether a section is read), then the case's own definition: its entry, rubrics, files folder, setup script, and stubs. When the file's own skill has no such case, or its evals cannot be read, a case of a skill that holds it answers. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/cli/).