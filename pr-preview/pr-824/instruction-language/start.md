# Getting started with AIL

> Opt an AGENTS.md or a SKILL.md in to AIL with instruction init, check it, and add the first dependency.

This page takes one `AGENTS.md` from plain Markdown to a checked AIL file. It needs `cyber-agentkit`, which the
[install page](https://cyber-uni.github.io/cyber-agentkit/packages/cyber-agentkit/install/) covers.

Start with this file:

```markdown title="AGENTS.md"
# AGENTS.md

## Commit discipline

Commit each unit of work. See [the style guide](docs/style.md).

### References

- The commit skill.

## Releases

Follow the commit rules first.

### References

- The release skill.
```

## 1. See the proposal

`instruction init` proposes the opt-in and an id for each section. It writes nothing yet.

```text
$ cyber-agentkit instruction init AGENTS.md --format text
AGENTS.md: proposed
opt-in: comment
AGENTS.md: agents-md
Commit discipline: commit-discipline; depends: docs/style.md
References: references
Releases: releases
References: references
```

It took the dependency on `docs/style.md` from the link that the section already has.

## 2. Write it

```sh
cyber-agentkit instruction init AGENTS.md --yes
```

The file now opts in, and each heading has a comment under it:

```markdown title="AGENTS.md"
<!-- ail 1.0 -->

# AGENTS.md

<!-- ail id: agents-md -->

## Commit discipline

<!-- ail id: commit-discipline; depends: docs/style.md -->

Commit each unit of work. See [the style guide](docs/style.md).
```

No wording changed. A second run changes nothing. Shorten any id you don't like now, before other files refer to it.

You can also skip `init` and write these comments by hand. Only the sections you want to refer to need an id.

## 3. Check it

```text
$ cyber-agentkit instruction check AGENTS.md --format text
AGENTS.md: passed (0 failing, 0 warnings)
```

## 4. Say what depends on what

"Follow the commit rules first" relies on another section, but nothing records that. Add it:

```sh
cyber-agentkit instruction annotate AGENTS.md releases depends '#commit-discipline'
```

Now the commit rules know who relies on them:

```text
$ cyber-agentkit instruction trace AGENTS.md commit-discipline --format text
id path: agents-md/commit-discipline
kind: section
dependents: 1
AGENTS.md:21: #commit-discipline
```

`instruction rename` would update that reference, and `instruction delete` refuses while it is there.

## 5. Keep it that way

Run both commands in CI:

```sh
cyber-agentkit instruction check AGENTS.md --strict
cyber-agentkit instruction format --check AGENTS.md
```

The first fails on a broken reference and, with `--strict`, on a likely typo. The second fails when the comments are
not in the standard layout. [Checking and editing](https://cyber-uni.github.io/cyber-agentkit/instruction-language/editing/) covers both.

## Opt out

Delete the opening `<!-- ail 1.0 -->` comment, or the `ail` line in the front matter. The other `ail` comments then mean
nothing to any tool, and you can delete them when you like.