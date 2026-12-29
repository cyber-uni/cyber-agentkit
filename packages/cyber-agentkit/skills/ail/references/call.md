# Answer a call from another skill

Another skill or plugin names this skill with an operation, a file, an address when the operation takes one, and that
operation's options. It wants the result, not a conversation.

1. Take the operation as a command of `SKILL.md`'s table, or `edit` for a change no command names. An operation the
   table does not have is `refused` with the reason `unknown-operation`.
2. Load that command's file and follow it, with what the caller gave. The call is the request to write: a caller that
   names `annotate`, `rename`, or another writing command has asked for that change. Take nothing the caller did not
   give; a missing file, address, or value is `refused` with the reason `missing-argument`.
3. A call never stands for the owner. Where a step needs the owner's okay, such as sealing or changing a settled text,
   and the call does not carry it with who gave it and when, write nothing and answer `needs-owner`, with the text to
   be confirmed. When the call does carry it, use it.
4. End the reply with this block, so the caller can act on it. Fill each line; leave none out.

   ```text
   ail-result: done | refused | needs-owner
   operation: <operation>
   file: <file>
   address: <address, or none>
   changed: <each file written, or none>
   reason: <the command's code and message, or why it was refused, or none>
   output: <what the command printed that the caller asked for, such as the edges `trace` found, or none>
   ```

In `output`, name each section by its heading or id, such as "Run depends on Setup", never by a position number the
command printed: read the file when the command gave only a line.

`done` means the operation ran, whether or not it had to write. `refused` means nothing was written.
