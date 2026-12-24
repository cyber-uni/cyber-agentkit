# ail-textmate

TextMate grammars that add the [agent instruction language][design] (AIL) to Markdown. They inject into the Markdown
grammar an editor already has, so ordinary Markdown keeps its colors.

This package is not published on npm yet.

## What is colored

| Form | Example |
| --- | --- |
| `ail` comments, on one line or several, with the version and keys | `<!-- ail 1.0; depends: ctl#setup -->` |
| Targets in a comment: paths, URLs, `ref:`, `asset:`, short keys, groups, ranges | `spec.md#{R1..R4, UC2}` |
| A bold ID that leads a heading, a list item, or a paragraph | `- **R1** Name files.` |
| A state after a bold ID, or alone on a line | `**R1** (approved)` |
| A mention | `[spec.md#R4]` |
| `ail`, `ail.depends`, `ail.imports.<key>`, and `ail.implements.<key>` in front matter | `ail: "1.0"` |

The scope names are standard ones, such as `keyword.control`, so each theme colors them its own way.

## Use

VS Code loads the two files in `syntaxes/` through `contributes.grammars`; see
[`vscode-ail`](https://github.com/cyber-uni/cyber-agentkit/tree/main/packages/vscode-ail).

Shiki loads the same two files. Inside this repository, add `ail-textmate` as a `workspace:*` dependency:

```js
import { createHighlighter } from 'shiki'
import ail from 'ail-textmate'

const highlighter = await createHighlighter({ langs: ['yaml', 'markdown', ail], themes: ['github-dark'] })
```

## Known limits

A grammar reads one line at a time and cannot run the language's parser.

- It cannot tell whether a file opts in, so the syntax is colored in every Markdown file.
- A mention in a heading is colored, though the language reads none there.
- A bold ID at the start of a line inside a paragraph is colored, though it declares nothing there.
- A state alone on a line is colored wherever the line is.
- A front matter key is colored when it is indented, whether or not it sits under `metadata`.

[design]: https://github.com/cyber-uni/cyber-agentkit/blob/main/docs/agent-instruction-language.md
