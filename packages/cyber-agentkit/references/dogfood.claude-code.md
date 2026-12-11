---
description: How /dogfood loads a plugin repository's own copy in Claude Code, turns off the installed copy, and reloads after an edit.
tags: [dogfood, claude-code]
notice: "One tier of the reference `dogfood.claude-code`. Another tier may override it: resolve it with the `reference` skill (`reference load dogfood.claude-code`), and read this file only when that cannot run."
---

## On

Scope: one session. Leaves nothing behind.

1. Build as the skill says.
2. Tell the user to start Claude Code with `claude --plugin-dir <plugin root>`. The flag cannot be applied to a running
   session. A `--plugin-dir` copy silently replaces an installed plugin of the same name, so the installed copy needs no
   change.

## Off

Start Claude Code without the flag. Nothing else was changed.

## Status

The session loaded the checkout's copy when `/plugin` lists the plugin with the path of the plugin root, and the
installed copy when it lists a cache folder under `~/.claude/plugins/cache`. Compare each built file under the root,
such as `skills/*/scripts/*.mjs`, with its source's modified time and report any older than the source.

## Sync

1. Build as the skill says.
2. Run `/reload-plugins` in the session. No version bump is needed.
