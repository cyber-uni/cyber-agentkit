# cyber-agentkit instruction history check

> Check that every plugin section (a file marked by front matter `instruction-section: 1`) whose wording changed since a baseline has a new history entry holding its wording at the baseline, for CI. A section new or removed since the baseline requires nothing, and a baseline that holds no sections (no manifest, no declaration, or no such folder) makes every section new. A history file beside a section file that lost its marker fails `section-marker-lost`, and a section body that does not begin with a heading line or holds an id comment, or a later heading at its first heading's level or higher, fails `section-body-malformed`, and a marked file whose id path `retire` would refuse fails `section-id-invalid`, and a section whose front matter `destination` is neither `global` nor `repository` fails `section-destination-invalid`. Reads the plugin's sections where its manifest declares them, now and at the baseline git ref; changes no file.

Check that every plugin section (a file marked by front matter `instruction-section: 1`) whose wording changed since a baseline has a new history entry holding its wording at the baseline, for CI. A section new or removed since the baseline requires nothing, and a baseline that holds no sections (no manifest, no declaration, or no such folder) makes every section new. A history file beside a section file that lost its marker fails `section-marker-lost`, and a section body that does not begin with a heading line or holds an id comment, or a later heading at its first heading's level or higher, fails `section-body-malformed`, and a marked file whose id path `retire` would refuse fails `section-id-invalid`, and a section whose front matter `destination` is neither `global` nor `repository` fails `section-destination-invalid`. Reads the plugin's sections where its manifest declares them, now and at the baseline git ref; changes no file.

## Synopsis

```text
cyber-agentkit instruction history check <options>
```

## Options

| Option | Type | Required | Description |
| --- | --- | --- | --- |
| `--base` | string | yes | The baseline: a git ref, such as `origin/main`. Sections are compared as they stood at the merge base of HEAD and the ref (the ref itself when they share none), so a branch is not charged for changes the ref gained since it was cut. |
| `--root` | string | no | The plugin root, the folder that holds its manifest. Defaults to the working folder. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1034/packages/cyber-agentkit/cli/).