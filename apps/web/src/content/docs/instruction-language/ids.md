---
title: Ids and addresses
description: How to name a section, a list item, or a paragraph in AIL, what makes an id a duplicate, and how an address such as UC2/R1 points at one of them.
---

An **id** is a name you declare for a section or an entry. An **entry** is one list item or one paragraph. An
**address** is how you point at either from somewhere else.

## Name a section

Put a comment under the heading:

```markdown
## Commit discipline

<!-- ail id: commits -->
```

An id written this way starts with a letter and holds letters, digits, and `-`.

The comment may sit directly under the heading or after a blank line. It never goes above the heading or on the
heading's own line.

A heading can also declare its id as a bold label:

```markdown
### **UC2** Import a report
```

The label has a fixed form, called an **Identifier**: one to three capital letters, then a number, then optional dotted
numbers, such as `R4`, `UC2`, or `UC3.2`. Specs use this form, because a reader sees the id on the page. A label without
the bold marks, or in backticks, declares nothing.

## Name a rule

A list item takes its id from a bold label at its start:

```markdown
- **R1** The file name holds the date.
- **R2** An empty report still writes a file.
  <!-- ail depends: #R1 -->
```

An item's own comment goes on an indented line at its end. It can hold `depends`, but not `id`.

A paragraph takes its id from a comment on the very next line:

```markdown
Never push to main.
<!-- ail id: no-push -->
```

Table rows can't declare an id yet.

## The same id in two places

An id only has to be unique within its parent. The **id path** joins the ids from the top of the file down to the
section or entry with `/`:

```markdown
## **UC1** Export a report

- **R1** The file name holds the date.

## **UC2** Import a report

- **R1** A file with no date is refused.
```

The two rules are `UC1/R1` and `UC2/R1`, and the file passes the check. Each section can number its own rules, and moving
a section never forces you to renumber.

These are duplicates, and fail the check:

- `R1` twice under `UC1`.
- `R1` under two headings that have no id. Neither heading adds to the path, so both rules are plain `R1`.

A section with no id is not part of the path. Its text belongs to the nearest section above it that has an id.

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
spec.md:8: error unresolved-edge: the edge `#R1` does not resolve: it names more than one section or entry: `UC1/R1`, `UC2/R1`; name one by a longer id path
```

Put the file's path in front to reach another file, relative to the file you write in: `spec.md#UC2/R1`. That file must
opt in too, because a file that doesn't has no ids.

To name several at once, use braces. `spec.md#{R1, R4}` names two, and `spec.md#{R1..R4}` names a range. Every id in
the range must exist.

## Choose a good id

- Name what the section is about, not where it is: `commits`, not `section-3`.
- Keep it when the heading changes. That is the reason to have one.
- To change it, use `instruction rename`, which updates the references.
