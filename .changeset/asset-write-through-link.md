---
"cyber-agentkit": patch
---

Asset commands no longer write outside their folder through a symlink. `asset create`, `update`, and `delete` stay inside the skill's `assets/` folder, and `asset select` and `create --copy` stay inside the repository when they write to the project, refusing anything else with the code `path-invalid`. `create --copy` never writes through a link to a file that does not exist; it answers `exists`. A symlink also cannot lead these writes into a `.git` or `node_modules` folder. Links you make in your own `~/.agents/assets` are still followed.
