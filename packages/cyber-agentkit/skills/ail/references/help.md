# Help

Show this list, then ask which command the user wants. Run no script and change no file.

| Command | Does | Example |
| --- | --- | --- |
| `help` | lists these commands | `/ail help` |
| `edit <change>` | makes a change to agent instructions, through the command that keeps them true | `/ail edit add a rule to AGENTS.md` |
| `call <operation> <file> [<address>]` | runs one operation for another skill and answers what was written or why not | `/ail call trace AGENTS.md commits` |
| `annotate <file> <address> <key> [<value>]` | sets or removes one annotation key | `/ail annotate spec.md R4 sdd.state approved` |
| `compare <wording A> <wording B>` | runs two wordings of an instruction and says which serves the repository better | `/ail compare AGENTS.md#commits drafts/commits.md` |
| `check <file>` | reports structural problems; changes nothing | `/ail check AGENTS.md` |
| `format [--check] <path>...` | rewrites opted-in files in canonical form, or says whether they are | `/ail format AGENTS.md` |
| `init <file>` | opts a file in to the instruction language | `/ail init AGENTS.md` |
| `find <file> <address>` | prints the section an address names | `/ail find AGENTS.md commits` |
| `tree <file>` | shows a file's syntax tree, or its node counts | `/ail tree AGENTS.md` |
| `trace <file> <address>` | shows where an id sits and what names it | `/ail trace AGENTS.md commits` |
| `rename <file> <address> <next-id>` | renames a heading or a bold ID, and every edge that named it | `/ail rename AGENTS.md notes remarks` |
| `delete <file> <address>` | removes a bold ID or a plugin's claim, once nothing needs it | `/ail delete AGENTS.md R2` |
| `move <file> <address> [--to <address>]` | moves a section under another parent, or to the file root | `/ail move AGENTS.md notes --to commits` |
| `split <file> <address> --at <heading> --next-id <id>` | splits a section at a heading inside it | `/ail split AGENTS.md commits --at Messages --next-id messages` |
| `merge <file> <keep> <from>` | merges two sections of the same parent | `/ail merge AGENTS.md commits messages` |
| `state <file> <address>` | says the state of a section or a rule, and who it came from | `/ail state AGENTS.md R2` |
| `seal <file> <address>` | seals a section or a rule, so a later edit is seen | `/ail seal AGENTS.md commits` |
| `history retire <id> --reason <text>` | records a shipped section's wording before it is reworded | `/ail history retire delegation --reason shorter` |
| `history check --base <ref>` | fails when a changed wording was not retired | `/ail history check --base origin/main` |
| `explain <file>` | says what a section depends on, and why an eval case went stale | `/ail explain AGENTS.md` |
| `judge <file>` | says whether a file's plugin sections are current, outdated, or edited | `/ail judge AGENTS.md` |

A request in words that names no command, such as which of two wordings works better, runs `compare`. A bare
`/instruction` shows this list.
