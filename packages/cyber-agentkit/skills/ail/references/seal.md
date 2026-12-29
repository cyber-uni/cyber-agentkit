# Seal a section or a statement

Write the `seal` of a section whose state is `approved`, `decided`, or `accepted`, or of a statement (a list item or
paragraph with a bold ID) in any state: the fingerprint of the text covered now, which `check` compares. A statement's
seal covers its state and words. On a settled state, writing or renewing a seal says the owner confirmed that text. On
any other state it records the text as last written, and confirms nothing.

1. Take the file and the address. When either is missing, ask for it.
2. Run `seal <file> <address>`. It writes nothing, and prints the covered text, its record (`from`), and the seal it
   would write. When the command fails, write nothing, and say why: the file does not opt in; nothing matches the
   address; the address is ambiguous; it is no section with a settled state and no statement (`not-settled`); or it has
   `seal` or `from` twice.
3. When the state is approved, decided, or accepted, show the owner that covered text and ask them to confirm it, unless
   their request already confirmed this text as it stands. Without that answer, stop here. For a statement in any other
   state, go on without asking the owner.
4. Run `seal --yes <file> <address>`. Add `--from "<who and when>"` with who confirmed a settled text; when they gave no
   name, ask. For any other state, add `--from` only to say where the statement came from. A renewed seal without
   `--from` keeps the record of the old text, and the command says so.
5. Report the section or statement, the seal, and its record. Say the owner confirmed it only when the state is settled.
