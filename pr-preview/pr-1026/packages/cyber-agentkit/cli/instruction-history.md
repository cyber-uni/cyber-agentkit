# cyber-agentkit instruction history

> Keep the retired wordings of a plugin's AGENTS.md sections: `retire` a section's current wording into its history, and `check` against a baseline that every changed section's wording was retired.

Keep the retired wordings of a plugin's AGENTS.md sections: `retire` a section's current wording into its history, and `check` against a baseline that every changed section's wording was retired.

## Synopsis

```text
cyber-agentkit instruction history <command>
```

## Subcommands

| Command | What it does |
| --- | --- |
| [`check`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/instruction-history-check/) | Check that every plugin section (a file marked by front matter `instruction-section: 1`) whose wording changed since a baseline has a new history entry holding its wording at the baseline, for CI. A section new or removed since the baseline requires nothing, and a baseline that holds no sections (no manifest, no declaration, or no such folder) makes every section new. A history file beside a section file that lost its marker fails `section-marker-lost`, and a section body that does not begin with a heading line or holds an id comment, or a later heading at its first heading's level or higher, fails `section-body-malformed`, and a marked file whose id path `retire` would refuse fails `section-id-invalid`, and a section whose front matter `destination` is neither `global` nor `repository` fails `section-destination-invalid`. Reads the plugin's sections where its manifest declares them, now and at the baseline git ref; changes no file. |
| [`retire`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1026/packages/cyber-agentkit/cli/instruction-history-retire/) | Retire a plugin section's current wording into its history: reads the section's body (its wording, without the front matter) where the plugin's manifest declares its sections, adds it as the newest entry of the section's history file, and writes that file. The section's own file is left for you to edit. A wording equal to the newest entry adds nothing. |