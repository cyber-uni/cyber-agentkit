---
metadata:
  ail: "0.1"
  ail.implements.write: ./README.md
  ail.imports.reference-bundle: ../../../../src/references/reference-bundle.ts
  ail.imports.reference-write-checks: ../../../../src/references/reference-write-checks.ts
  ail.imports.reference-write: ../../../../src/references/reference-write.ts
  ail.imports.reference-migrate: ../../../../src/references/reference-migrate.ts
  ail.imports.reference-write-location: ../../../../src/references/reference-write-location.ts
  ail.imports.reference-customize: ../../../../src/references/reference-customize.ts
---

# Realization: reference write

The [write](README.md) design criteria are realized in `src/references/`.

## R114

- **R114.1** (induced) command -> customizer: integration test `src/references/reference-customize-statements.command.test.ts` `reference/write R114: a step that names another file of a plugin does not place its file of the name (K35)`.
  <!-- ail sdd.from: reference-customize -->
- **R114.2** (induced) command -> customizer: integration test `src/references/reference-customize.command.test.ts` `stops warning once the new plugin is added, and drops it from declined`.
  <!-- ail sdd.from: reference-customize -->
- **R114.3** (induced) command -> customizer: integration test `src/references/reference-customize.command.test.ts` `removes declined with the picks (--extends none)`.
  <!-- ail sdd.from: reference-customize -->
- **R114.4** (induced) command -> customizer: integration test `src/references/reference-customize-statements.command.test.ts` `R269, reference/write R114: a plugin the picks leave out is recorded as declined beside the list, so a load is quiet`.
  <!-- ail sdd.from: reference-customize -->

## R225

- **R225.1** (induced) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: refuses a folder in a repository of its own, which load does not read, writing nothing`.
  <!-- ail sdd.from: reference-write-checks -->
- **R225.2** (induced) commands -> validator: integration test `src/references/reference-create.command.test.ts` `R225: judges a linked folder by where it leads`.
  <!-- ail sdd.from: reference-write-checks -->
- **R225.3** (induced) commands -> validator: integration test `src/references/reference-customize.command.test.ts` `R225: refuses --in a folder in a repository of its own, which load does not read, writing nothing`.
  <!-- ail sdd.from: reference-write-checks -->
- **R225.4** (induced) commands -> validator: integration test `src/references/reference-delete.command.test.ts` `R225: deletes a file left in a folder in a repository of its own, which load does not read`.
  <!-- ail sdd.from: reference-write-checks -->

## R226

- **R226.1** (induced) commands -> validator: integration test `src/references/reference-write-links.test.ts` `customize refuses to delete a file whose picks were all it held`.
  <!-- ail sdd.from: reference-write-location -->
- **R226.2** (induced) commands -> writer: integration test `src/references/reference-write-links.test.ts` `delete refuses a metadata file linked outside, and keeps the data file`.
  <!-- ail sdd.from: reference-write -->
- **R226.3** (induced) commands -> validator: integration test `src/references/reference-write-links.test.ts` `--in: customize refuses a file linked outside`.
  <!-- ail sdd.from: reference-write-location -->
- **R226.4** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `writes nothing into a references folder linked outside`.
  <!-- ail sdd.from: reference-bundle -->
- **R226.5** (induced) commands -> writer: integration test `src/references/reference-write-links.test.ts` `are written through, and deleted as the link`.
  <!-- ail sdd.from: reference-write -->
- **R226.6** (induced) commands -> validator: integration test `src/references/reference-write-links.test.ts` `covers the repo scope when the home folder is the project folder, given as itself or as a link`.
  <!-- ail sdd.from: reference-write-location -->

## R227

- **R227.1** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `still changes the other files of the plan`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.2** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `moves neither a data file nor its metadata file when one is linked outside`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.3** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `does not move a file onto a link to nothing`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.4** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `moves a file to a name that a file linked outside does not take`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.5** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `reads once a folder that two places lead to`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.6** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `reads as the user’s own a folder the repository only links to`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.7** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `gives the new name to another file when the one a link to a moved file holds stays`.
  <!-- ail sdd.from: reference-migrate -->
- **R227.8** (induced) commands -> migrator: integration test `src/references/reference-write-links.test.ts` `keeps a file’s own change when a sibling linked out keeps its name from moving`.
  <!-- ail sdd.from: reference-migrate -->

## R228

- **R228.1** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `writes nothing when a link in the repository leads the folder into node_modules`.
  <!-- ail sdd.from: reference-bundle -->
- **R228.2** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `writes through a bridge to the skill folder inside the repository`.
  <!-- ail sdd.from: reference-bundle -->
- **R228.3** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `with no .git, keeps the plugin root as the boundary of a folder below it`.
  <!-- ail sdd.from: reference-bundle -->
- **R228.4** (induced) commands -> bundler: integration test `src/references/reference-write-links.test.ts` `refuses a link out of a clone below a home folder that is a repository`.
  <!-- ail sdd.from: reference-bundle -->
