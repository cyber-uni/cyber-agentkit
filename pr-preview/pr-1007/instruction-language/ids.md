# Ids and addresses

> How a section gets its id in AIL, how to name a list item or a paragraph, what makes an id a duplicate, and how an address such as UC2/R1 points at one of them.

An **id** is the name of a section or an entry. An **entry** is one list item or one paragraph. An **address** is how you
point at either from somewhere else. Every id is text you can see: no comment declares one.

## A section's id

A section's id is its heading's Markdown anchor, as GitHub writes it: lower case, punctuation other than `-` and `_`
removed, and each space written `-`.

```markdown
## Commit discipline
```

Its id is `commit-discipline`. You don't declare anything. A heading with no letter in it, such as `## 2026`, has no id.

The cost is that rewording the heading changes the id. Ask your agent to rename the section, and it updates every reference.
The command it runs is [`instruction rename`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1007/instruction-language/editing/#restructure).

When a section has to keep its id through a new heading, lead the heading with a bold label:

```markdown
### **UC2** Import a report
```

Its id is `UC2`. The label has a fixed form, called an **Identifier**: one to three capital letters, then a number, then
optional dotted numbers, such as `R4`, `UC2`, or `UC3.2`. A label without the bold marks, or in backticks, declares
nothing.

## Name a rule

A list item or a paragraph takes its id from a bold label at its start:

```markdown
- **R1** The file name holds the date.
- **R2** An empty report still writes a file.
  <!-- ail depends: #R1 -->

**R3** Never push to main.
```

An item's own comment goes on an indented line at its end. A paragraph's goes on the very next line.

A table row can't declare an id. Declare it on a rule, and cite it in the row:

```markdown
| Rule | When |
| --- | --- |
| [#R1] | Every export |

- **R1** The file name holds the date.
```

The table can come before or after the rules it cites. Keep the full rule in the statement, and let the row summarize it.

## The same id in two places

An id only has to be unique within its parent. The **id path** joins the ids from the top of the file down to the
section or entry with `/`, the file's title included:

```markdown
# Spec

## **UC1** Export a report

- **R1** The file name holds the date.

## **UC2** Import a report

- **R1** A file with no date is refused.
```

The two rules are `spec/UC1/R1` and `spec/UC2/R1`, and the file passes the check. Each section can number its own
rules, and moving a section never forces you to renumber.

`R1` twice under `UC1` is a duplicate, and fails the check. Two headings with the same text under one parent pass until
something refers to them, and then that reference is ambiguous.

## Point at one

An address is the id path, or any part of its end. For the file above:

| Address | Names |
| --- | --- |
| `#UC1/R1` | The first rule |
| `#UC2/R1` | The second rule |
| `#UC2` | The import section |
| `#R1` | Nothing: it matches both, so the check fails and lists them |

Use the shortest address that is clear. If someone adds a second `R1` later, the check reports each short address that
stopped being clear:

```text
spec.md:13: error unresolved-mention: the mention `#R1` does not resolve: it names more than one section or entry: `spec/UC1/R1`, `spec/UC2/R1`; name one by a longer id path
```

Put the file's path in front to reach another file, relative to the file you write in: `spec.md#UC2/R1`. That file must
opt in too, because a file that doesn't has no ids.

To name several at once, use braces. `spec.md#{R1, R4}` names two, and `spec.md#{R1..R4}` names a range. Every id in
the range must exist.

## Choose a good id

- Name what the section is about, not where it is: `## Commit discipline`, not `## Section 3`.
- Give a bold label to a rule, or to a section whose heading you expect to reword.
- To change a heading or a label that something refers to, ask your agent to rename it, so the references follow.

## Files written with `id:`

Earlier versions declared an id in the comment, as in `<!-- ail id: commits -->`. That key is no longer read, and the
check warns of it. `instruction format` takes it out and keeps your references working: it writes a plugin's id as
`plugin:`, an Identifier as a bold label, and points the file's own references to any other id at the heading's anchor.
It doesn't update other files that used a removed id. It warns with the old and new address (`renamed-address`), and `instruction check` fails on each reference that no longer resolves.