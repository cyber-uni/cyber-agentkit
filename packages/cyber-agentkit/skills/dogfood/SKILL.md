---
name: dogfood
description: Run a repository's own plugin copy in the running harness, and see which copy loaded. As in "dogfood this plugin", "run my worktree's version of the plugin, not the installed one", "which copy of the plugin is this session running", or "/dogfood status".
argument-hint: "help | on | off | status | sync"
metadata:
  references: dogfood.claude-code dogfood.codex dogfood.copilot-cli dogfood.cursor
---

# Dogfood

Route the request to one mode, then follow the running harness's reference for that mode.

## Modes

| Mode | Use it when |
| --- | --- |
| `help` | the user gave no arguments, or wants to know what each mode does: follow [help.md](references/help.md), and skip the Steps |
| `on` | the user wants this checkout's plugin to run in place of the installed copy |
| `off` | the user wants the installed copy back |
| `status` | the user wants to know which copy the session loaded, and whether its build is older than the source |
| `sync` | the user has edited the plugin and wants the edit live |

A request in words that names no mode is a `status`. With no arguments, follow `help`.

## Steps

1. Find the plugin root: the nearest folder, from the working folder up, that holds `plugin.json` or
   `.claude-plugin/plugin.json`. With none, stop and say so. The checkout needs no special handling: work on the copy in
   the current folder, worktree or not.
2. Find the harness. Run, from the working folder:

   ```sh
   node <this skill's folder>/scripts/cyber-agentkit.mjs --format json
   ```

   Take the one running harness it reports. When it reports none, or the user named another, use the user's.
3. Load the reference for the harness (`dogfood.claude-code`, `dogfood.codex`, `dogfood.copilot-cli`, or
   `dogfood.cursor`) with the `reference` skill of `cyber-agentkit`, and follow its section for the mode.
4. Take the build commands from the plugin's `package.json` scripts: `plugin:build` for the built skill scripts and
   manifests, and `build` for the library, when each exists. Run each that exists in `sync`, and in `on` before the
   harness steps. A repository without them has nothing to build.
5. After `on`, print this pointer for the user to paste into their `AGENTS.md`, and write it nowhere yourself:

   ```md
   - Run `/dogfood on` in a new worktree.
   - Run `/dogfood status` before you judge a change by running it.
   ```
6. Report what the mode changed, the scope it holds (this session, this repository, or every session), what it leaves
   behind, and what the user must still do, such as restart or reload.

## Rules

- Change only what the reference's section for the mode names. Turn the installed copy off at the narrowest scope the
  reference offers, never uninstall it, and say when the only scope is user-wide.
- A reference step that needs the user's action (a restart, a trust prompt) is reported as theirs to do.

## Done when

- **C1.** `status` named the copy the session loaded, the plugin root it came from, and whether the build is older than
  the source, or said the harness cannot tell.
- **C2.** `on` and `off` changed only what the harness's reference names, and the reply said the scope and what is left
  behind.
- **C3.** `on` ended with the two-line `AGENTS.md` pointer, and no `AGENTS.md` changed.
- **C4.** `sync` ran each build command the plugin's `package.json` defines before any reload or reinstall step.
- **C5.** No plugin was uninstalled.
- **C6.** With no arguments, or `help`, the reply listed every mode with what it does, no script ran, and no file
  changed.
