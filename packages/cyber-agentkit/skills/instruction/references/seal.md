# Seal a section

Write the `seal` of a section whose state is `approved`, `decided`, or `accepted`: the fingerprint of the text the state
covers now, which `check` compares. Writing or renewing a seal says the owner confirmed that text. The command's name is
provisional.

1. Take the file and the section's address. When either is missing, ask for it.
2. Run `seal` only when the owner confirmed the text as it now stands. Without that answer, show the text the state
   covers, ask them, and write nothing.
3. Run `seal <file> <address>`. It writes the file in place.
4. Report the section, and whether it was sealed or already sealed. When the command fails, write nothing more, and say
   why: the file does not opt in; no section matches the address; the address is ambiguous; the section has no settled
   state (`not-settled`); or it has `seal` twice.
