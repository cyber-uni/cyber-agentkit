---
description: How /dogfood loads a plugin repository's own copy in GitHub Copilot CLI and restarts after an edit.
tags: [dogfood, copilot-cli]
notice: "One tier of the reference `dogfood.copilot-cli`. Another tier may override it: resolve it with the `reference` skill (`reference load dogfood.copilot-cli`), and read this file only when that cannot run."
---

## On

Scope: one session. Leaves nothing behind.

1. Build as the skill says.
2. Tell the user to start Copilot CLI with `copilot --plugin-dir <plugin root>`.
3. When a project skill or agent of the same name exists, the plugin's copy is silently ignored: say so, and name each
   such skill.
4. Whether the installed copy also loads when two plugins share a name is not documented. When `status` shows both,
   offer `copilot plugin disable <plugin>`, and say it is user-wide, because a per-repository form is not verified.

## Off

Start Copilot CLI without the flag. When `on` disabled the installed copy, `copilot plugin enable <plugin>` undoes it.

## Status

Run `copilot plugin list` and report each copy of the plugin with its path. Compare each built file with its source's
modified time as the skill says.

## Sync

1. Build as the skill says.
2. Tell the user to run `/restart` or start a new session. No update is needed.
