# Seal a section or a statement

Write the `seal` of a section whose state is `approved`, `decided`, or `accepted`, or of a statement (a list item or
paragraph with a bold ID) in any state: the fingerprint of the text covered now, which `check` compares. A statement's
seal covers its state and words, and also each tool key it names, such as `sdd.grade`. On a settled state, writing or renewing a seal says the owner confirmed that text. On
any other state it records the text as last written, and confirms nothing.

1. Take the file and the address. When either is missing, ask for it.
2. When the request is to guard a tool's key too, add `--cover <tool>.<key>` to each `seal` run below, separating several
   with commas. It takes the whole list; without it a renewed seal keeps the keys it names. A section's seal names no key.
   Run `seal <file> <address>`. It writes nothing, and prints the covered text, its record (`from`), and the seal it
   would write. When the command fails, write nothing, and say why: the file does not opt in; nothing matches the
   address; the address is ambiguous; it is no section with a settled state and no statement (`not-settled`); it has
   `seal` or `from` twice; a covered name is no tool's key (`not-a-tool-key`); or the statement does not have a covered
   key (`key-not-held`).
3. When the state is approved, decided, or accepted, show the owner that covered text and ask them to confirm it, unless
   their request already confirmed this text as it stands. Without that answer, stop here. For a statement in any other
   state, go on without asking the owner.
4. Run `seal --yes <file> <address>`. Add `--from "<who and when>"` with who confirmed a settled text; when they gave no
   name, ask. For any other state, add `--from` only to say where the statement came from. A renewed seal without
   `--from` keeps the record of the old text, and the command says so.
5. Report the section or statement, the seal, its record, and each key the seal covers. Say the owner confirmed it only when the state is settled.
