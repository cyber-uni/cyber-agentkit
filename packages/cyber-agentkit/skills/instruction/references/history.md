# Keep a section's wording history

A plugin that ships `AGENTS.md` sections keeps each section's retired wordings, so a later tool recognises a section
written from an old wording. `retire` records the current wording before the author rewords a section; `check --base`
fails a change that skipped it, for CI. Both act on the plugin whose root is the working folder, or the folder `--root`
names.

## The layout

The plugin's `plugin.json` declares one folder at `extensions["org.cyberuni.cyber-agentkit"].sections`, relative to the
plugin root. The folder holds, for each section, `<id>.md` and its history `<id>.history.md`; a nested id `a/b` is
`a/b.md` and `a/b.history.md` in nested folders. The id comes from the path, and the namespace is the manifest `name`.

A section file is a section only when its front matter holds the marker `instruction-section: 1`, beside any metadata.
Its wording is its body. The body opens with one heading line, has no later heading at the same or a higher level
(deeper subsections are fine), and holds no claim comment (`<!-- ail plugin: ... -->`). Front matter, a leading BOM, leading blank
lines, trailing whitespace, and the line-ending style are not part of the wording.

## 1. Retire before rewording

When the author is about to reword a section:

1. Run `history retire <id> --reason <text>`, with `--date <date>` to set the entry's date (today's, local, by default)
   and `--root <folder>` for a plugin elsewhere. The reason is required and not blank.
2. It adds the section's current wording as the newest entry of its history file, creating the file when there is none,
   and leaves the section's own file unchanged. A wording equal to the newest entry adds nothing and the reply says `unchanged`.
3. Then the author edits the section. Edit it only after `retire` ran; do not reword it yourself unasked.
4. When it fails, name the code: `section-not-found` (no such id), `section-marker-lost` (the file lost its marker),
   `bad-id` (not a plain id path: no whitespace, `\`, or `:` in a segment), `bad-reason` (the reason is blank),
   `section-body-malformed` (fix the body first; nothing was written), `history-unparseable` (an entry in the history
   does not parse; the hint points at it; nothing was written). Without a manifest or a sections declaration it fails
   `manifest-missing` or `sections-undeclared`.

## 2. Check in CI

Run `history check --base <git ref>`, such as `origin/main`. It reads the sections now and at the merge base of HEAD and
the ref, so a branch is not charged for what the ref gained since, and changes no file. It passes, exit 0, and says how
many sections changed, when each changed section's newest history entry equals its wording at the baseline. A section new
or removed since the baseline requires nothing, and a baseline that declares no sections (no manifest, no declaration,
or no such folder) passes: the first adoption. A rename is a removed section and a new one, so it starts an empty
history.

A failure names each section by its history key and gives one code. Do what the code says:

| Code | Meaning | Do |
| --- | --- | --- |
| `history-entry-missing` | the wording changed and the history gained no entry | undo the edit, run `retire` with the baseline wording, then edit again; or add the entry for the baseline wording |
| `history-entry-differs` | the newest entry holds other text than the wording at the baseline | make the newest entry the baseline wording; the message says when a lower entry holds it |
| `section-marker-lost` | a history sits beside a section file without the marker | restore `instruction-section: 1` in the section's front matter |
| `section-body-malformed` | the body breaks a rule, named in the message (no leading heading, a later heading at the same or a higher level, a claim comment) | fix the body |
| `section-id-invalid` | a marked file's id path is one `retire` refuses | rename the file to a plain id path |
| `baseline-unreadable` | git cannot resolve the ref, a git read failed, or the baseline's manifest does not parse; on stderr with the cause | fix the ref; in a shallow CI checkout fetch the base ref, such as `fetch-depth: 0` on `actions/checkout` |

Report each failing section and code as printed, and offer a fix only when the author asks.
