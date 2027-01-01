---
tests:
  - uninstall-instruction.test.ts
  - install.command.test.ts
---

# Uninstall and list: take out what install put in

## Intent

`instruction install` adds an always-on instruction as a section of an instruction file or as a SessionStart hook.
`instruction list` says what it added, and `instruction uninstall <name>` takes one of them out. The uninstall never
removes or rewrites anything install did not put there; where it cannot tell, it leaves the text and says so.

- **U1** (derived) install and uninstall find each harness's hook file, and recognize its command, through the same
  code. The command every released version writes is recognized.
- **U2** (derived) without `--as` nothing is written: the user sees what would be removed, then picks the form, as with
  install.
- **U3** (derived) other hooks, of the same event and the same matcher group included, and other settings keep their
  content and order. The file is written as install writes it. A list left empty goes, and so does a hook file that is
  named for the install and holds nothing else.
- **U4** (derived) a settings file or a record that does not parse is refused, and nothing is changed.
- **U5** (derived) `--as section` of install records the file, the text, and what it added around it, beside the hook's
  copies in `.agents/instructions/`. A section that install found already there is not recorded, so it is not removed.
- **U6** (derived) a section left as installed is removed with what install added, which restores the file. A section or
  hook edited since is reported and left unless the user asks for it anyway. A text that can no longer be told apart is
  never taken from the file.
- **U7** (derived) the copy of the text is deleted when the last hook that reads it is removed, and kept while a hook
  file that may read it cannot be read.
- **U8** (derived) a name that is not installed changes nothing and says so, and says where else it is installed.
- **U9** (derived) the list gives each install's name, form, harness, scope, and version, and marks one older than the
  running version.

## Known limits

- (derived) a section installed by 3.10.0 or earlier left no record, so it is neither listed nor removed.
- (derived) only the hook files install writes are read. A hook moved to another file, or installed under a harness
  home folder the environment no longer names, is not seen and does not keep the copy.
