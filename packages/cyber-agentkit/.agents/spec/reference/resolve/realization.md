---
metadata:
  ail: "1.0"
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

- **R6.1** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246: the author’s later change of another statement comes through`.
  <!-- ail sdd.from: reference-statements -->
- **R6.2** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R254: a heading matches the one with its bold ID, and otherwise the one with its text`.
  <!-- ail sdd.from: reference-statements -->

## R8

- **R8.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R8: an entry of a step’s own extends only brings its file in`.
  <!-- ail sdd.from: reference-laid-over -->
- **R8.2** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R8: a default’s own extends places it above the plugin it names`.
  <!-- ail sdd.from: reference-laid-over -->

## R9

- **R9.1** (induced) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R9: a plugin’s file of another name is reported apart, each with its own outcome`.
  <!-- ail sdd.from: reference-statements -->

## R53

- **R53.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R53, R113: a step that names another file of a plugin leaves its file of the name out, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->

## R54

- **R54.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R54: a cycle that only two uses of two files close between them is a cycle`.
  <!-- ail sdd.from: reference-laid-over -->
- **R54.2** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R54: two files of one plugin are no repeat, and one file at two places is`.
  <!-- ail sdd.from: reference-laid-over -->

## R55

- **R55.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R55: an extends of default alone stands with no default there`.
  <!-- ail sdd.from: reference-laid-over -->

## R56

- **R56.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R56: no warning of a plugin over the default when a step or an item names a file of that plugin`.
  <!-- ail sdd.from: reference-laid-over -->

## R113

- **R113.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R53, R113: a step that names another file of a plugin leaves its file of the name out, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->

## R174

- **R174.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: metadata merges one level deep, so an override keeps the opt-in it does not set`.
  <!-- ail sdd.from: reference-compose -->
- **R174.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R174: an override that sets the opt-in replaces it`.
  <!-- ail sdd.from: reference-compose -->

## R175

- **R175.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R175, UC1.23: a layer whose metadata is not a map contributes no keys and warns, and the rest is used`.
  <!-- ail sdd.from: reference-compose -->

## R176

- **R176.1** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: replace composes over nothing, so the lower layers metadata is dropped`.
  <!-- ail sdd.from: reference-compose -->
- **R176.2** (induced) resolver -> composer: integration test `src/references/reference-composed-front.test.ts` `R176: a layer with merge: remove drops the metadata below it, and a layer above it still adds its own`.
  <!-- ail sdd.from: reference-compose -->

## R203

- **R203.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R203.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the path of the file that answers in another form`.
  <!-- ail sdd.from: reference-where -->
- **R203.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: reference-where -->
- **R203.4** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->
- **R203.5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like %s, and loading reads each one once written`.
  <!-- ail sdd.from: reference-where -->
- **R203.6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a file like the one that answers now, not like the one below it`.
  <!-- ail sdd.from: reference-where -->
- **R203.7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: suggests a Markdown selection for an ambiguous name, and loading reads it`.
  <!-- ail sdd.from: reference-where -->
- **R203.8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: keeps giving a Markdown selection that loading reads, after it settles an ambiguous data name`.
  <!-- ail sdd.from: reference-where -->
- **R203.9** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203: gives the file under the new name when asked for an older name`.
  <!-- ail sdd.from: reference-where -->

## R204

- **R204.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: reference-where -->
- **R204.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->
- **R204.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: reference-where -->
- **R204.4** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: reference-where -->
- **R204.5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the Markdown file of a project folder that holds only a data file, which is never read`.
  <!-- ail sdd.from: reference-where -->
- **R204.6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: reference-where -->
- **R204.7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: reference-where -->
- **R204.8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: reference-where -->
- **R204.9** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204: gives the README.md loading reads when git ignores only the <name>.md beside it`.
  <!-- ail sdd.from: reference-where -->

## R205

- **R205.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R205: gives the --in folder’s project section file, and refuses a folder not below the root`.
  <!-- ail sdd.from: reference-where -->
- **R205.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R205: refuses an --in that is not below the root as a usage error`.
  <!-- ail sdd.from: reference-where -->

## R206

- **R206.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R206.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R207

- **R207.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R207.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R207: gives the files a write creates, and no heading paths, for a missing name`.
  <!-- ail sdd.from: reference-where -->
- **R207.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R207: gives no heading paths for a name whose main document is not Markdown`.
  <!-- ail sdd.from: reference-where -->

## R208

- **R208.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: reference-where -->
- **R208.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->

## R209

- **R209.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R203, R206, R207, R209: gives the repo and user files, who each reaches, the main heading paths, and the stack used`.
  <!-- ail sdd.from: reference-where -->
- **R209.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R206, R208, R209: gives the repo and user files, who each reaches, the heading paths, and the read-only stack`.
  <!-- ail sdd.from: reference-where -->
- **R209.3** (induced) resolver -> composer: integration test `src/references/reference-where.test.ts` `R209: tells two files of one plugin in the stack apart, bottom first`.
  <!-- ail sdd.from: reference-compose -->

## R210

- **R210.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R208, R210: gives the options and the files a selection goes to on an ambiguous name, never the plugins`.
  <!-- ail sdd.from: reference-where -->
- **R210.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R210: exits 0 on an ambiguous name, giving the options a selection chooses between`.
  <!-- ail sdd.from: reference-where -->

## R211

- **R211.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R211: gives no files for an invalid name`.
  <!-- ail sdd.from: reference-where -->
- **R211.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R211: exits 0 on an invalid name, answering its status (J1, E12)`.
  <!-- ail sdd.from: reference-where -->

## R212

- **R212.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a file hidden by a replace above it, file there or not, naming the contribution`.
  <!-- ail sdd.from: reference-where -->
- **R212.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: does not mark a file hidden by a replace with no body`.
  <!-- ail sdd.from: reference-where -->
- **R212.3** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->
- **R212.4** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R212: marks a Markdown file a data file above it hides, and does not leave it out`.
  <!-- ail sdd.from: reference-where -->

## R213

- **R213.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R213: does not mark a project section file hidden by a repo replace, only a managed one`.
  <!-- ail sdd.from: reference-where -->
- **R213.2** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R204, R212, R213: takes --in, giving that folder’s project section file and the managed contribution that hides it`.
  <!-- ail sdd.from: reference-where -->

## R220

- **R220.1** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out a place where a Markdown file answers first, with why`.
  <!-- ail sdd.from: reference-where -->
- **R220.2** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder, which has no project section`.
  <!-- ail sdd.from: reference-where -->
- **R220.3** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder git ignores, there or not, its file tracked or not`.
  <!-- ail sdd.from: reference-where -->
- **R220.4** (induced) command -> where: integration test `src/references/reference-where.command.test.ts` `R203, R220: gives each place left out with why`.
  <!-- ail sdd.from: reference-where -->
- **R220.5** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R220: leaves out every place above the document of an interface, and any project folder`.
  <!-- ail sdd.from: reference-where -->
- **R220.6** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out the --in folder of an ambiguous name, whose selection a folder cannot hold`.
  <!-- ail sdd.from: reference-where -->
- **R220.7** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: leaves out a folder in another repository (root in git: %s)`.
  <!-- ail sdd.from: reference-where -->
- **R220.8** (induced) resolver -> where: integration test `src/references/reference-where.test.ts` `R204, R220: judges a linked --in folder by where it leads`.
  <!-- ail sdd.from: reference-where -->

## R214

- **R214.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: reference-project-sections -->

## R215

- **R215.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R214, R215: orders several plugins of one package so each follows the plugins its own extends names, else by name`.
  <!-- ail sdd.from: reference-project-sections -->
- **R215.2** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R215: keeps name order, and loads, when the plugins of one package extend each other`.
  <!-- ail sdd.from: reference-project-sections -->
- **R215.3** (induced) resolver -> composer: integration test `src/references/reference-package-plugins.command.test.ts` `R215: counts a plugin its laid-over list names, whichever of its files, with no warning`.
  <!-- ail sdd.from: reference-compose -->

## R216

- **R216.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing, with no warning, for a plugin that ships only a data file of the name`.
  <!-- ail sdd.from: reference-project-sections -->
- **R216.2** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R216: adds nothing for a declared package that is not a plugin, or a plugin without the name`.
  <!-- ail sdd.from: reference-project-sections -->

## R217

- **R217.1** (induced) resolver -> sections: integration test `src/references/reference-package-plugins.command.test.ts` `R217: records the package plugin in a folder inside its package, and not in a folder outside it`.
  <!-- ail sdd.from: reference-project-sections -->

## R223

- **R223.1** (induced) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223: composes the same whichever files have Windows line endings`.
  <!-- ail sdd.from: reference-document -->
- **R223.2** (induced) resolver -> document: integration test `src/references/reference-line-endings.test.ts` `R223, R201: a file with Windows line endings that opts in composes to canonical form`.
  <!-- ail sdd.from: reference-document -->
- **R223.3** (induced) resolver -> customizer: integration test `src/references/reference-line-endings.test.ts` `R223: a write to a file with Windows line endings leaves its body as it was`.
  <!-- ail sdd.from: reference-customize -->

## R224

- **R224.1** (induced) resolver -> document: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a reference reads the same with and without the mark`.
  <!-- ail sdd.from: reference-document, reference-contribution -->
- **R224.2** (induced) resolver -> writer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: an edit changes the front matter that is there, and keeps the mark first`.
  <!-- ail sdd.from: create-reference -->
- **R224.3** (induced) resolver -> customizer: integration test `src/references/reference-byte-order-mark.test.ts` `R224: customize picks into a file with the mark, and loading reads the pick`.
  <!-- ail sdd.from: reference-customize -->
- **R224.4** (induced) resolver -> bundler: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a bundled copy is the same with and without the mark`.
  <!-- ail sdd.from: reference-bundle -->
- **R224.5** (induced) resolver -> loads: integration test `src/references/reference-byte-order-mark.test.ts` `R224: a skill's declared loads are read with the mark`.
  <!-- ail sdd.from: reference-loads -->

## R235

- **R235.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R235: a plugin whose only step is skipped sits right above the owner’s version`.
  <!-- ail sdd.from: reference-laid-over -->

## R246

- **R246.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: applies once at the first place, with every section any of them takes`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.2** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: applies whole when one takes it whole, whichever comes first`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.3** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: a change one of them makes to it stays when the later one brings it in too`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.4** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: a file the list names applies as listed, and the load warns of the rest`.
  <!-- ail sdd.from: reference-laid-over -->
- **R246.5** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R246: there is no such warning when the list takes all that the others would`.
  <!-- ail sdd.from: reference-laid-over -->

## R247

- **R247.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R247: the first that names a section decides its operation, and the rest applies as the first that takes it whole says`.
  <!-- ail sdd.from: reference-laid-over -->
- **R247.2** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R247: it comes with all that any of them has it build on`.
  <!-- ail sdd.from: reference-laid-over -->
- **R247.3** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R247: a listed file builds on what its own step says, and what the others would add stays out`.
  <!-- ail sdd.from: reference-laid-over -->

## R248

- **R248.1** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R248: a skill default’s step may name no other reference, and the load says so with or without a plugin`.
  <!-- ail sdd.from: reference-laid-over -->
- **R248.2** (induced) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R248: a plugin’s file of another name may not name default`.
  <!-- ail sdd.from: reference-laid-over -->
