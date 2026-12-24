# Seal a section

Write the `seal` of a section whose state is `approved`, `decided`, or `accepted`: the fingerprint of the text the state
covers now, which `check` compares. Writing or renewing a seal says the owner confirmed that text.

1. Take the file and the section's address. When either is missing, ask for it.
2. Run `seal <file> <address>`. It writes nothing, and prints the text the state covers, its record (`from`), and the
   seal it would write. When the command fails, write nothing, and say why: the file does not opt in; no section matches
   the address; the address is ambiguous; the section has no settled state (`not-settled`); or it has `seal` or `from`
   twice.
3. Show the owner that covered text and ask them to confirm it, unless their request already confirmed this text as it
   stands. Without that answer, stop here.
4. Run `seal --yes <file> <address>`, adding `--from "<who and when>"` with who confirmed it. When they gave no name,
   ask; a renewed seal without `--from` keeps the record of the old text, and the command says so.
5. Report the section, the seal, and its record.
