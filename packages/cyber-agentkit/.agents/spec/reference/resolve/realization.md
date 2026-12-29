---
metadata:
  ail: "0.1"
  ail.implements.resolve: ./README.md
  ail.imports.reference-document: ../../../../src/references/reference-document.ts
  ail.imports.reference-compose: ../../../../src/references/reference-compose.ts
  ail.imports.reference-project-sections: ../../../../src/references/reference-project-sections.ts
  ail.imports.reference-where: ../../../../src/references/reference-where.ts
  ail.imports.reference-customize: ../../../../src/references/reference-customize.ts
  ail.imports.reference-contribution: ../../../../src/references/reference-contribution.ts
  ail.imports.create-reference: ../../../../src/references/create-reference.ts
  ail.imports.reference-bundle: ../../../../src/references/reference-bundle.ts
  ail.imports.reference-loads: ../../../../src/references/reference-loads.ts
  ail.imports.reference-laid-over: ../../../../src/references/reference-laid-over.ts
  ail.imports.reference-statements: ../../../../src/references/reference-statements.ts
---

# Realization: reference resolve

The [resolve](README.md) design criteria are realized in `src/references/`.

The `where` criteria R203 to R213 and the package plugin criteria R214 to R217 (#747) end in tests of `where` (`reference-where.ts`), its command, and the project sections reader (`reference-project-sections.ts`), which have no piece spec yet either.

## R6

- **R6.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246: the author’s later change of another statement comes through`.
  <!-- ail sdd.from: reference-statements -->
- **R6.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R254: a heading matches the one with its bold ID, and otherwise the one with its text`.
  <!-- ail sdd.from: reference-statements -->
- **R6.3** (derived) document -> statements: integration test `src/references/resolve-reference.test.ts` `patches by default: a section replaces the text it matches, and the rest is kept`.
  <!-- ail sdd.from: reference-statements -->
- **R6.4** (derived) document -> statements: integration test `src/references/resolve-reference.test.ts` `keeps the text below a patched section with empty text, and patches its subsections`.
  <!-- ail sdd.from: reference-statements -->
- **R6.5** (derived) document -> statements: integration test `src/references/resolve-reference.test.ts` `adds a section that matches nothing at the end, with no warning`.
  <!-- ail sdd.from: reference-statements -->
- **R6.6** (derived) document -> statements: integration test `src/references/resolve-reference.test.ts` `adds a subsection that matches nothing at the end of its parent section`.
  <!-- ail sdd.from: reference-statements -->

## R8

- **R8.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R8: an entry of a step’s own extends only brings its file in`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R8: a default’s own extends places it above the plugin it names`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.3** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `makes the name ambiguous when no extends orders two plugins, with each plugin and the default as options`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.4** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `orders plugins by their own extends`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.5** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `builds the stack from the highest written extends; a plugin left out is not used`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.6** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `brings in each step's own extends beneath it`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.7** (derived) resolver -> list: integration test `src/references/reference-extends-reference.test.ts` `follows the named file's own bare steps under that name`.
  <!-- ail sdd.from: reference-laid-over -->

## R9

- **R9.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R9: a plugin’s file of another name is reported apart, each with its own outcome`.
  <!-- ail sdd.from: reference-statements -->
- **R9.2** (derived) document -> statements: integration test `src/references/resolve-reference.test.ts` `reports each section with the contributions that supplied it`.
  <!-- ail sdd.from: reference-statements -->
- **R9.3** (derived) document -> statements: integration test `src/references/resolve-reference.test.ts` `applies each step with its own merge key, else the plugin’s own merge, else patch`.
  <!-- ail sdd.from: reference-statements -->

## R53

- **R53.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R53, R113: a step that names another file of a plugin leaves its file of the name out, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->
- **R53.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R53: a default the written extends leaves out is not used`.
  <!-- ail sdd.from: reference-laid-over -->
- **R53.3** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `builds the stack from the highest written extends; a plugin left out is not used`.
  <!-- ail sdd.from: reference-laid-over -->
- **R53.4** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `warns that a lower contribution's different extends is not used`.
  <!-- ail sdd.from: reference-laid-over -->

## R54

- **R54.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R54: a cycle that only two uses of two files close between them is a cycle`.
  <!-- ail sdd.from: reference-laid-over -->
- **R54.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R54: two files of one plugin are no repeat, and one file at two places is`.
  <!-- ail sdd.from: reference-laid-over -->
- **R54.3** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `makes a cycle only plugins wrote ambiguous`.
  <!-- ail sdd.from: reference-laid-over -->
- **R54.4** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `collapses an adjacent repeat, and makes a plugin at two separate places ambiguous`.
  <!-- ail sdd.from: reference-laid-over -->
- **R54.5** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `ignores a plugin listing itself, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->

## R55

- **R55.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R55: an extends of default alone stands with no default there`.
  <!-- ail sdd.from: reference-laid-over -->
- **R55.2** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `skips a step not installed, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->
- **R55.3** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `reads an extends whose every step is missing as not written, and falls through`.
  <!-- ail sdd.from: reference-laid-over -->
- **R55.4** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `skips a default step with nothing there with no warning, and the trace shows it`.
  <!-- ail sdd.from: reference-laid-over -->

## R56

- **R56.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R56: no warning of a plugin over the default when a step or an item names a file of that plugin`.
  <!-- ail sdd.from: reference-laid-over -->
- **R56.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R56: no such warning of a plugin whose own extends names the default`.
  <!-- ail sdd.from: reference-laid-over -->
- **R56.3** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `puts the default lowest with no written extends, and warns that a plugin answers over it`.
  <!-- ail sdd.from: reference-laid-over -->
- **R56.4** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `stops warning once an extends names the default`.
  <!-- ail sdd.from: reference-laid-over -->

## R113

- **R113.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R53, R113: a step that names another file of a plugin leaves its file of the name out, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->
- **R113.2** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `warns about a plugin installed after the pick, naming it and how to add it or leave it out`.
  <!-- ail sdd.from: reference-laid-over -->
- **R113.3** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `names every undecided plugin in one warning`.
  <!-- ail sdd.from: reference-laid-over -->
- **R113.4** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `does not warn about a declined plugin, and the trace says who declined it`.
  <!-- ail sdd.from: reference-laid-over -->
- **R113.5** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `warns from a user extends with the user scope in the command`.
  <!-- ail sdd.from: reference-laid-over -->
- **R113.6** (derived) resolver -> list: integration test `src/references/resolve-reference.test.ts` `raises no warning when a managed extends builds the stack`.
  <!-- ail sdd.from: reference-laid-over -->

## R174

- **R174.1** (derived) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: metadata merges one level deep, so an override keeps the opt-in it does not set`.
  <!-- ail sdd.from: reference-compose -->
- **R174.2** (derived) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: an override that sets the opt-in replaces it`.
  <!-- ail sdd.from: reference-compose -->

## R175

- **R175.1** (derived) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used`.
  <!-- ail sdd.from: reference-compose -->

## R176

- **R176.1** (derived) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped`.
  <!-- ail sdd.from: reference-compose -->
- **R176.2** (derived) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own`.
  <!-- ail sdd.from: reference-compose -->

## R203

- **R203.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R203.2** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the path of the file that answers in another form`.
  <!-- ail sdd.from: reference-where -->
- **R203.3** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: reference-where -->
- **R203.4** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->
- **R203.5** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like %s, and loading reads each one once written`.
  <!-- ail sdd.from: reference-where -->
- **R203.6** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like the one that answers now, not like the one below it`.
  <!-- ail sdd.from: reference-where -->
- **R203.7** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a Markdown selection for an ambiguous name, and loading reads it`.
  <!-- ail sdd.from: reference-where -->
- **R203.8** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: keeps giving a Markdown selection that loading reads, after it settles an ambiguous data name`.
  <!-- ail sdd.from: reference-where -->
- **R203.9** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the file under the new name when asked for an older name`.
  <!-- ail sdd.from: reference-where -->

## R204

- **R204.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: reference-where -->
- **R204.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->
- **R204.3** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: reference-where -->
- **R204.4** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: reference-where -->
- **R204.5** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the Markdown file of a project folder that holds only a data file, which is never read`.
  <!-- ail sdd.from: reference-where -->
- **R204.6** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: reference-where -->
- **R204.7** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: reference-where -->
- **R204.8** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: reference-where -->
- **R204.9** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the README.md loading reads when git ignores only the <name>.md beside it`.
  <!-- ail sdd.from: reference-where -->

## R205

- **R205.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: reference-where -->
- **R205.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R205: refuses an --in that is not below the root as a usage error`.
  <!-- ail sdd.from: reference-where -->

## R206

- **R206.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R206.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R207

- **R207.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R207.2** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: reference-where -->
- **R207.3** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R207: gives no heading paths for a name whose main document is not Markdown`.
  <!-- ail sdd.from: reference-where -->

## R208

- **R208.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: reference-where -->
- **R208.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R209

- **R209.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R209.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->
- **R209.3** (derived) resolver -> composer: integration test `src/references/reference-where.test.ts` `R209: tells two files of one plugin in the stack apart, bottom first`.
  <!-- ail sdd.from: reference-compose -->
- **R209.4** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R209: gives the default the stack uses in its place among the plugins`.
  <!-- ail sdd.from: reference-where -->

## R210

- **R210.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: reference-where -->
- **R210.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R210: exits 0 on an ambiguous name, giving the options a selection chooses between`.
  <!-- ail sdd.from: reference-where -->

## R211

- **R211.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R211: gives no files for an invalid name`.
  <!-- ail sdd.from: reference-where -->
- **R211.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R211: exits 0 on an invalid name, answering its status (J1, E12)`.
  <!-- ail sdd.from: reference-where -->

## R212

- **R212.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a file hidden by a replace above it, file there or not, naming the contribution`.
  <!-- ail sdd.from: reference-where -->
- **R212.2** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: does not mark a file hidden by a replace with no body`.
  <!-- ail sdd.from: reference-where -->
- **R212.3** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->
- **R212.4** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a Markdown file a data file above it hides, and does not leave it out`.
  <!-- ail sdd.from: reference-where -->

## R213

- **R213.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R213: does not mark a project section file hidden by a repo replace, only a managed one`.
  <!-- ail sdd.from: reference-where -->
- **R213.2** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->

## R220

- **R220.1** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out a place where a Markdown file answers first, with why`.
  <!-- ail sdd.from: reference-where -->
- **R220.2** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: reference-where -->
- **R220.3** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: reference-where -->
- **R220.4** (derived) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R220: gives each place left out with why`.
  <!-- ail sdd.from: reference-where -->
- **R220.5** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out every place above the document of an interface, and any project folder`.
  <!-- ail sdd.from: reference-where -->
- **R220.6** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: reference-where -->
- **R220.7** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: reference-where -->
- **R220.8** (derived) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: reference-where -->

## R214

- **R214.1** (derived) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: reference-project-sections -->

## R215

- **R215.1** (derived) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: reference-project-sections -->
- **R215.2** (derived) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R215: keeps name order, and loads, when the plugins of one package extend each other`.
  <!-- ail sdd.from: reference-project-sections -->
- **R215.3** (derived) resolver -> composer: integration test `src/references/reference-package-plugins.command.test.ts` `R215: counts a plugin its laid-over list names, whichever of its files, with no warning`.
  <!-- ail sdd.from: reference-compose -->

## R216

- **R216.1** (derived) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing, with no warning, for a plugin that ships only a data file of the name`.
  <!-- ail sdd.from: reference-project-sections -->
- **R216.2** (derived) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing for a declared package that is not a plugin, or a plugin without the name`.
  <!-- ail sdd.from: reference-project-sections -->

## R217

- **R217.1** (derived) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R217: records the package plugin in a folder inside its package, and not in a folder outside it`.
  <!-- ail sdd.from: reference-project-sections -->

## R223

- **R223.1** (derived) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223: composes the same whichever files have Windows line endings`.
  <!-- ail sdd.from: reference-document -->
- **R223.2** (derived) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223, R201: a file with Windows line endings that opts in composes to canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R223.3** (derived) resolver -> customizer: integration test `src/references/reference-line-endings.test.ts` `R223: a write to a file with Windows line endings leaves its body as it was`.
  <!-- ail sdd.from: reference-customize -->

## R224

- **R224.1** (derived) resolver -> document: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a reference reads the same with and without the mark`.
  <!-- ail sdd.from: reference-document, reference-contribution -->
- **R224.2** (derived) resolver -> writer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: an edit changes the front matter that is there, and keeps the mark first`.
  <!-- ail sdd.from: create-reference -->
- **R224.3** (derived) resolver -> customizer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: customize picks into a file with the mark, and loading reads the pick`.
  <!-- ail sdd.from: reference-customize -->
- **R224.4** (derived) resolver -> bundler: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a bundled copy is the same with and without the mark`.
  <!-- ail sdd.from: reference-bundle -->
- **R224.5** (derived) resolver -> loads: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a skill's declared loads are read with the mark`.
  <!-- ail sdd.from: reference-loads -->

## R235

- **R235.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R235: a plugin whose only step is skipped sits right above the owner’s version`.
  <!-- ail sdd.from: reference-laid-over -->
- **R235.2** (derived) resolver -> list: integration test `src/references/reference-ownership.test.ts` `applies right above the owner and is named in one line with both commands`.
  <!-- ail sdd.from: reference-laid-over -->
- **R235.3** (derived) resolver -> list: integration test `src/references/reference-ownership.test.ts` `is ambiguous for two plugins loaded by hand that nothing owns`.
  <!-- ail sdd.from: reference-laid-over -->

## R246

- **R246.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: applies once at the first place, with every section any of them takes`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: applies whole when one takes it whole, whichever comes first`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: a change one of them makes to it stays when the later one brings it in too`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.4** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: a file the list names applies as listed, and the load warns of the rest`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.5** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: there is no such warning when the list takes all that the others would`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.6** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: under a laid-over list it applies once at the first place too, with a change made to it`.
  <!-- ail sdd.from: reference-laid-over -->

## R247

- **R247.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R247: the first that names a section decides its operation, and the rest applies as the first that takes it whole says`.
  <!-- ail sdd.from: reference-laid-over -->
- **R247.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R247: it comes with all that any of them has it build on`.
  <!-- ail sdd.from: reference-laid-over -->
- **R247.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R247: a listed file builds on what its own step says, and what the others would add stays out`.
  <!-- ail sdd.from: reference-laid-over -->

## R248

- **R248.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R248: a skill default’s step may name no other reference, and the load says so with or without a plugin`.
  <!-- ail sdd.from: reference-laid-over -->
- **R248.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R248: a plugin’s file of another name may not name default`.
  <!-- ail sdd.from: reference-laid-over -->
