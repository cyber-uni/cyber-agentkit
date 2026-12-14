---
"cyber-agentkit": minor
---

Read an agent instruction file into a model. `parseInstructionFile(text, path)` reads an opted-in Markdown file (`metadata.instruction-lang` in frontmatter, or an `<!-- instruction-lang: 1.0 -->` comment before the first heading) into its sections, section ids, `depends` edges, the text each section owns and reaches, and the problems it found, and returns `undefined` for a file that does not opt in. It is lenient: unknown annotation keys are kept, other comments are skipped, reserved syntax stays plain text, and a duplicate id or an unresolved edge is reported in the model. `resolveInstructionEdges(model, lookup)` resolves edges into other opted-in files. `instructionModelSchema` is the JSON Schema of the model.
