---
description: How /dogfood loads a plugin repository's own copy in Cursor through the local plugins folder, and re-copies after an edit.
tags: [dogfood, cursor]
notice: "One tier of the reference `dogfood.cursor`. Another tier may override it: resolve it with the `reference` skill (`reference load dogfood.cursor`), and read this file only when that cannot run."
---

## On

Scope: every Cursor session on this machine, because the local plugins folder is user-wide. Leaves a copy of the plugin
under `~/.cursor/plugins/local/<plugin>`.

1. Build as the skill says.
2. Copy the plugin root, never a symlink (Cursor skips a symlink to a repository elsewhere on disk), to
   `~/.cursor/plugins/local/<plugin>`. Before it, look at that folder: when it holds a copy from another checkout, say
   which checkout, and ask the user before replacing it. No claim check on it exists yet.
3. Both the local copy and a marketplace copy of the same name load, and neither replaces the other. Tell the user to
   disable or remove the installed copy while testing, in Cursor's plugin settings.
4. Tell the user to run Developer: Reload Window, or restart Cursor.

## Off

Remove `~/.cursor/plugins/local/<plugin>`, only when its contents came from this checkout, and tell the user to reload
the window.

## Status

Report whether `~/.cursor/plugins/local/<plugin>` exists, and compare its built files with the checkout's. Cursor
shows no log of which copy loaded: say that, and report both copies when the installed one is not removed.

## Sync

1. Build as the skill says.
2. Re-copy the plugin root over `~/.cursor/plugins/local/<plugin>`.
3. Tell the user to reload the window.
