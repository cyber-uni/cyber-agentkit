# Help

Show this list, then ask which mode the user wants. Run no script and change no file.

| Mode | Does | Example |
| --- | --- | --- |
| `help` | lists these modes | `/asset help` |
| `list` | lists the files in a skill's `assets/` folder | `/asset list the release-notes assets` |
| `show <path>` | reads a text asset | `/asset show template.md of release-notes` |
| `create <path>` | adds a new asset | `/asset create checklist.md in release-notes` |
| `create <name> --copy <tier>` | starts an override as a copy of an existing asset | `/asset override the release-notes template for this project` |
| `update <path>` | changes an existing asset | `/asset update template.md of release-notes` |
| `delete <path>` | removes an asset | `/asset delete template.md of release-notes` |
| `load <name>` | reads the asset a skill loads by name, after overrides | `/asset load template for release-notes` |
| `names` | lists which asset names exist | `/asset names for release-notes` |
| `where <name>` | says where an override of a name would go | `/asset where would I override template.md` |
| `select <name> <option>` | chooses which plugin's file, or the skill's own, answers a name | `/asset select rules.json from acme` |

A request in words needs no mode name. A bare `/asset` shows this list.
