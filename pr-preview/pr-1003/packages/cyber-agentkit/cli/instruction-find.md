# cyber-agentkit instruction find

> Print the section or the entry of an opted-in agent instruction file that an address names: first its full id path (`id path:`, the namespace on the first id, as `plugin:parent/child`), then a blank line, then the file's own text of the section and the subsections under it, or of the entry (the paragraph's lines, or the whole list item). `--format json` gives `kind` (`section` or `entry`), `idPath`, `sectionId` (the bare id), `namespace` (null for the owner's own section and for an entry), and `range` beside `text`. The address is a section or entry id, or an id path (`parent/child`, `section/entry`) or its trailing part, matched as an edge matches it. In an always-loaded file an id may carry a plugin namespace (`plugin:id`), which the address may leave out when only one section matches. An address that equals a section's full id path names that section, even when other sections match it with the namespace left out (`delegation` names the owner's own section, not `plugin:delegation`). Fails when the file does not opt in, no section or entry matches the address, or it matches more than one section or entry and the address does not equal one section's full id path with every other match differing from it by namespace alone (for example the same id under different parents, or a top-level `b` beside `a/b` and the address `b`), in which case it lists each full id path.

Print the section or the entry of an opted-in agent instruction file that an address names: first its full id path (`id path:`, the namespace on the first id, as `plugin:parent/child`), then a blank line, then the file's own text of the section and the subsections under it, or of the entry (the paragraph's lines, or the whole list item). `--format json` gives `kind` (`section` or `entry`), `idPath`, `sectionId` (the bare id), `namespace` (null for the owner's own section and for an entry), and `range` beside `text`. The address is a section or entry id, or an id path (`parent/child`, `section/entry`) or its trailing part, matched as an edge matches it. In an always-loaded file an id may carry a plugin namespace (`plugin:id`), which the address may leave out when only one section matches. An address that equals a section's full id path names that section, even when other sections match it with the namespace left out (`delegation` names the owner's own section, not `plugin:delegation`). Fails when the file does not opt in, no section or entry matches the address, or it matches more than one section or entry and the address does not equal one section's full id path with every other match differing from it by namespace alone (for example the same id under different parents, or a top-level `b` beside `a/b` and the address `b`), in which case it lists each full id path.

## Synopsis

```text
cyber-agentkit instruction find <arguments>
```

## Arguments

| Argument | Type | Required | Description |
| --- | --- | --- | --- |
| `file` | string | yes | The instruction file. |
| `id` | string | yes | The address of a section or an entry: an id, an id path such as `commit-discipline/references`, or a trailing part of one. |

Every command also takes the [global options](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1003/packages/cyber-agentkit/cli/).