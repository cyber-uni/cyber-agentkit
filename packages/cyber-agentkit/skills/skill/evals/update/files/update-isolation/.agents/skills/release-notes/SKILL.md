---
name: release-notes
description: Write the release notes for a release from its merged pull requests, draft the changelog entry, or draft the announcement. Asked as "write the release notes", "draft the changelog for 2.0", or "announce the release".
argument-hint: "<command>"
---

# Release notes

Route the request to one command, load its file, and follow it.

| Command | Use it when | Instructions |
| --- | --- | --- |
| `write` | the notes for a release are to be written | [write.md](references/write.md) |
| `changelog` | the changelog entry for a release is to be drafted | [changelog.md](references/changelog.md) |
| `announce` | the announcement for a release is to be drafted | [announce.md](references/announce.md) |

## Done when

Before reporting done, check each of these against the result. Report any that fails.

- **C1.** `RELEASE_NOTES.md` starts with a `## Release notes` heading.
- **C2.** The changelog entry lists each merged pull request once.
- **C3.** The announcement is at most five sentences.
