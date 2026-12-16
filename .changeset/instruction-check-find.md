---
"cyber-agentkit": minor
---

Check an agent instruction file and print a section by id. `cyber-agentkit instruction check <file>` reports the structural problems of an instruction file: a duplicate id, an id that is not a name, and an edge to nothing fail it (exit 1); an extra id, reserved syntax, text after an annotation, an annotation key the language does not know, and a key of the language placed where it has no effect are warnings, and a managed region at the end of an `AGENTS.md` or `CLAUDE.md` is reported as an `info` line that fails nothing; a file that does not opt in passes. `cyber-agentkit instruction find <file> <id>` prints the section that declares the id, found by id so it survives a reworded heading; the first section wins when an id is declared twice. The library exports `findInstructionSection(text, path, id)` and `checkInstructionFile(text, path, lookup?)`.
