---
"cyber-agentkit": minor
---

Add `writeJsonFile(path, value)`, which writes JSON the way the repository's own formatter would. It writes with the indentation `.editorconfig` gives the file, else tabs, and ends with a newline. Then it runs the Biome, Prettier, or dprint configured for the file on it in place, so the file follows the repository's settings, such as its line width, and a file the configuration excludes is left as written. A formatter that is configured but not installed, or that fails, never fails the write: the file stays unformatted and a warning says so.
