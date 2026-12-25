# Dogfood

A developer or agent working in a plugin repository asks `/dogfood` to make the running harness load that
repository's own copy of its plugin (skills, built scripts, hooks, agents) instead of the one installed from the
marketplace, and gets back which copy is loaded and what to rebuild and reload after an edit. It does not install or
publish a plugin: `universal-plugin` and the marketplace do that.

| Mode | Does |
| --- | --- |
| `help` | lists the modes, as a bare `/dogfood` does; runs no script and changes no file |
| `on` | loads this checkout's copy and turns the installed one off, at the narrowest scope the harness offers |
| `off` | undoes `on` |
| `status` | reports which copy the session loaded and whether its build is stale |
| `sync` | rebuilds, then reloads or reinstalls so an edit takes effect |

Each harness's steps are a reference, `dogfood.<harness>`, so a user or repository can patch one harness's steps through
the reference tiers. Installed as a Claude Code plugin, it is `/cyber-agentkit:dogfood` (pnpm install: `pnpm-cyber-agentkit-dogfood`).

The shared claim on a harness's shared development copy (Cursor, Codex) is not built yet: the library work is tracked
apart, and until it lands the Cursor and Codex references tell the user to check for another checkout themselves.

## Research

Full research is in the design issue, [cyber-agentkit#472](https://github.com/cyber-uni/cyber-agentkit/issues/472): no
existing skill covers the job, and each harness's documentation was read and, for Codex, tested.
