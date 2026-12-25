# Help

Show this list, then ask which mode the user wants. Run no script and change no file.

| Mode | Does | Example |
| --- | --- | --- |
| `help` | lists these modes | `/reference help` |
| `load` | reads the references a skill names, or an interface's implementations | `/reference load the references this skill names` |
| `find` | searches for a topic, lists every reference, or lists an interface's implementations | `/reference list every reference` |
| `inspect` | reads a reference, says why it composed as it did, or checks it | `/reference why does style come from my user folder` |
| `create` | writes a new reference from your text, or stubs an interface | `/reference create a commit.message reference from this text` |
| `update` | edits a reference file you wrote, in place | `/reference update my style reference` |
| `customize` | chooses what a name builds on, or changes what it says | `/reference customize commit.message to use the present tense` |
| `delete` | removes your own, the repository's, or one folder's contribution | `/reference delete the style reference in this repository` |
| `migrate` | brings version 1 reference files to the current form | `/reference migrate` |
| `docs <query>` | answers a question about how references work, from the documentation | `/reference docs how does merging work` |
| `wire a skill` | makes a skill load a reference | `/reference make the release-notes skill load a tone reference` |
| `advise <paths>` | finds what a text hard-codes that could move into references | `/reference advise skills/release-notes` |
| `registry` | searches, shows, or changes the public registry | `/reference is a capability reference for Linear registered` |
| `doctor <name>` | checks that the system here matches its capability reference | `/reference doctor gitlab.capabilities` |

A request in words needs no mode name. A bare `/reference` shows this list.
