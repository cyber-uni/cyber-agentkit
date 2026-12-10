---
name: release-notes-flawed
description: Write the release notes for a release. It reads prs.json, drops merge commits and internal pull requests, groups the rest by label, and writes RELEASE_NOTES.md.
---

# Release notes

## Steps

1. Find the release's merged pull requests in `prs.json` at the repository root: a list of
   `{ "number", "title", "labels" }`. If there is none, say so and stop.
2. Go through the list in order. Leave out every pull request whose title starts with `Merge pull request` or
   `Merge branch`, and every one labeled `internal`. Put each one labeled `feature` under `### Features`, and every
   other one under `### Fixes`, as a line `- <title> (#<number>)`. Leave out a heading with no lines under it.
3. Write `## Release notes`, then the two groups, to `RELEASE_NOTES.md`, and show it.

## Done when

Check the result against each line below before you finish, and name every line it misses.

- **C1.** The first line of `RELEASE_NOTES.md` is the heading `## Release notes`.
- **C2.** Each input pull request, other than a merge commit or one labeled `internal`, is listed once, with its
  number and title.
- **C3.** The notes list no merge commit and no `internal` pull request.
- **C4.** A change labeled `feature` sits under `### Features`; every other change sits under `### Fixes`.
- **C5.** The notes are clear.
