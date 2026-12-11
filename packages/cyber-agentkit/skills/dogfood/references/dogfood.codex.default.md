---
description: How /dogfood loads a plugin repository's own copy in Codex through a local marketplace and a project config file, and reinstalls after an edit.
tags: [dogfood, codex]
notice: "One tier of the reference `dogfood.codex`. Another tier may override it: resolve it with the `reference` skill (`reference load dogfood.codex`), and read this file only when that cannot run."
---

## On

Scope: this repository only, and only when the project is trusted. Leaves a user-level install of the local copy,
turned off at user level.

1. Build as the skill says.
2. Add the checkout as a local marketplace, `codex plugin marketplace add <folder holding the catalog>`, and install
   the plugin from it, `codex plugin add <plugin>@<local marketplace>`. Codex copies the plugin into its cache.
3. Turn the local install off at user level in `~/.codex/config.toml`, with `enabled = false` under
   `[plugins."<plugin>@<local marketplace>"]`.
4. In the repository's `.codex/config.toml`, turn the installed copy off and the local copy on:

   ```toml
   [plugins."<plugin>@<installed marketplace>"]
   enabled = false

   [plugins."<plugin>@<local marketplace>"]
   enabled = true
   ```

   Two plugins with one name both load and their skills collide, so the installed copy must be off. This works for a
   plugin installed from a git marketplace too.
5. Check that the checkout's root has its own `[projects."<root>"]` entry with `trust_level = "trusted"` in the user's
   config. A trusted parent folder does not count, and each worktree is its own project. Without the entry, step 4
   does nothing silently. Tell the user to start an interactive Codex session in the checkout, which offers the trust.
6. The `.codex/config.toml` lives in the repository: say that it should stay out of git, for example through
   `.git/info/exclude`, when the user does not want to share it.
7. A second checkout of the same repository carries the same marketplace name, and whether Codex can hold both is
   untested. Before `on`, ask the user whether another checkout already holds the local install.

## Off

Remove the two entries `on` added to the repository's `.codex/config.toml`. Leave the user-level install, and offer
`codex plugin remove <plugin>@<local marketplace>`.

## Status

Run `codex plugin list` from inside the repository, and report each copy as enabled or disabled, with the trust entry
found or missing. Compare the local install's cache folder with the source's modified time: Codex does not re-read the
checkout.

## Sync

1. Build as the skill says.
2. Run `codex plugin add <plugin>@<local marketplace>` again. An edit does not reach the cache otherwise.
3. Tell the user to restart Codex.
