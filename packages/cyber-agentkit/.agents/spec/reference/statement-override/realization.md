---
metadata:
  ail: "0.1"
  ail.implements.statement-override: ./spec.md
  ail.imports.reference-check-warnings: ../../../../src/references/reference-check-warnings.ts
  ail.imports.reference-citations: ../../../../src/references/reference-citations.ts
  ail.imports.reference-laid-over: ../../../../src/references/reference-laid-over.ts
  ail.imports.reference-picks: ../../../../src/references/reference-picks.ts
  ail.imports.reference-project-sections: ../../../../src/references/reference-project-sections.ts
  ail.imports.reference-statements: ../../../../src/references/reference-statements.ts
---

# Realization: reference statement-override

The realization of the [statement-override](spec.md) design criteria: the laid-over list, the statements two files merge by, their
citations, and the picks a customization writes, all in `src/references/`.

## R246

- **R246.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246, R247, R248, R251: %s replaces, adds, and removes one, and keeps the others and the text with no label`.
  <!-- ail sdd.from: reference-statements -->
- **R246.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246: the author’s later change of another statement comes through`.
  <!-- ail sdd.from: reference-statements -->
- **R246.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246: paragraphs merge as list items do, and each takes the form of the one below`.
  <!-- ail sdd.from: reference-statements -->
- **R246.4** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246: they merge the same where %s opts in through front matter`.
  <!-- ail sdd.from: reference-statements -->

## R247

- **R247.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246, R247, R248, R251: %s replaces, adds, and removes one, and keeps the others and the text with no label`.
  <!-- ail sdd.from: reference-statements -->
- **R247.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R247: a numbered list goes on with its next number, and a loose one stays loose`.
  <!-- ail sdd.from: reference-statements -->

## R248

- **R248.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246, R247, R248, R251: %s replaces, adds, and removes one, and keeps the others and the text with no label`.
  <!-- ail sdd.from: reference-statements -->
- **R248.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R248: remove takes a group and a range`.
  <!-- ail sdd.from: reference-statements -->
- **R248.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R248: removing the last statement leaves one blank line before the next heading`.
  <!-- ail sdd.from: reference-statements -->

## R249

- **R249.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R249, R250, R258: with %s, the section is replaced whole`.
  <!-- ail sdd.from: reference-statements -->

## R250

- **R250.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R250: a file that has not opted in is read as before, whatever its comments say`.
  <!-- ail sdd.from: reference-statements -->
- **R250.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R249, R250, R258: with %s, the section is replaced whole`.
  <!-- ail sdd.from: reference-statements -->

## R251

- **R251.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R246, R247, R248, R251: %s replaces, adds, and removes one, and keeps the others and the text with no label`.
  <!-- ail sdd.from: reference-statements -->
- **R251.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R251: a list item with no label stays where it is among the labelled ones`.
  <!-- ail sdd.from: reference-statements -->

## R252

- **R252.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R252: labelled statements beside other text keep the ones below, and the other text goes last`.
  <!-- ail sdd.from: reference-statements -->

## R253

- **R253.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R253: text with no labelled statement replaces the section, and each one lost is named`.
  <!-- ail sdd.from: reference-statements -->
- **R253.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R253: the text replaces that of the section only, and its subsections stay`.
  <!-- ail sdd.from: reference-statements -->

## R254

- **R254.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R254: a heading matches the one with its bold ID, and otherwise the one with its text`.
  <!-- ail sdd.from: reference-statements -->
- **R254.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R254: a statement matches only within the matched section`.
  <!-- ail sdd.from: reference-statements -->
- **R254.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R254: of two sections below with one heading the first is matched (rare case)`.
  <!-- ail sdd.from: reference-statements -->
- **R254.4** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R254: a statement of a section does not match one with its ID in a subsection`.
  <!-- ail sdd.from: reference-statements -->

## R255

- **R255.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R255: a replaced statement loses its comment, and one the override writes is kept`.
  <!-- ail sdd.from: reference-statements -->

## R256

- **R256.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R256, R194: an override that alone supplies the guide holds none of the three keys`.
  <!-- ail sdd.from: reference-statements -->
- **R256.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R256: nor does one that is laid over another, or a file taken for one section`.
  <!-- ail sdd.from: reference-statements -->

## R257

- **R257.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R257: %s: nothing changes, with a warning`.
  <!-- ail sdd.from: reference-statements -->
- **R257.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R257: an ID the override both removes and writes is replaced, with a warning`.
  <!-- ail sdd.from: reference-statements -->
- **R257.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R257: a nested ID that went with a statement a personal file removed still warns, since none names it (rare case)`.
  <!-- ail sdd.from: reference-statements -->
- **R257.4** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R257: an ID that the repository or a plugin removed warns`.
  <!-- ail sdd.from: reference-statements -->
- **R257.5** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R257: an over warns too where %s`.
  <!-- ail sdd.from: reference-statements -->
- **R257.6** (derived) document -> statements: integration test `src/references/reference-check.test.ts` `R257, R281: it passes once the author %s a section under a title that the file merges with`.
  <!-- ail sdd.from: reference-statements -->

## R258

- **R258.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R258: combine, by %s, keeps both, and an override above acts on each`.
  <!-- ail sdd.from: reference-statements -->
- **R258.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R249, R250, R258: with %s, the section is replaced whole`.
  <!-- ail sdd.from: reference-statements -->
- **R258.3** (derived) document -> statements: integration test `src/references/reference-laid-over.test.ts` `R258, R289: base, %s over labelled statements`.
  <!-- ail sdd.from: reference-statements -->

## R259

- **R259.1** (derived) resolver -> sections: integration test `src/references/reference-project-sections.test.ts` `R259: an extends, a remove, or an over in one changes nothing, and each warns`.
  <!-- ail sdd.from: reference-project-sections -->

## R260

- **R260.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R260: one that goes with the statement that holds it is named`.
  <!-- ail sdd.from: reference-statements -->
- **R260.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R260: there is no warning for one the override writes or removes too`.
  <!-- ail sdd.from: reference-statements -->

## R261

- **R261.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R261: five tiers each change one statement over the result below them`.
  <!-- ail sdd.from: reference-statements -->

## R262

- **R262.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R268, R262: a plugin the list leaves out does not apply, and an import alone chooses nothing`.
  <!-- ail sdd.from: reference-laid-over -->
- **R262.2** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R262: an import and a citation leave the stack as it was`.
  <!-- ail sdd.from: reference-citations -->

## R263

- **R263.1** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R263: a citation of a file on the list names the statement of the guide, and its short key is gone`.
  <!-- ail sdd.from: reference-citations -->

## R264

- **R264.1** (derived) resolver -> sections: integration test `src/references/reference-project-sections.test.ts` `R264: its citation of the main document names it there, and one of its own text stays`.
  <!-- ail sdd.from: reference-project-sections -->
- **R264.2** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R264: so does one of any other file the guide is built from, in full or by a short key, of a section or the whole`.
  <!-- ail sdd.from: reference-citations -->
- **R264.3** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R264: a citation in front matter is written so too`.
  <!-- ail sdd.from: reference-citations -->
- **R264.4** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R264: it has enough of the path to name one place, for the author’s own citations too`.
  <!-- ail sdd.from: reference-citations -->
- **R264.5** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R264: it names the text the agent gets, whichever file wrote it`.
  <!-- ail sdd.from: reference-citations -->
- **R264.6** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R264: a citation of a file outside the guide still names it, in full where the guide lacks its short key`.
  <!-- ail sdd.from: reference-citations -->

## R265

- **R265.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R265: a file that both removes a statement and cites it fails`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R265.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R265: it only warns when the author’s or a managed file holds the citation`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R265.3** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R265, R298: a plugin’s update never fails the check, and its own source folder does`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R265.4** (derived) resolver -> sections: integration test `src/references/reference-project-sections.test.ts` `R265: a citation of a removed statement in one warns`.
  <!-- ail sdd.from: reference-project-sections -->
- **R265.5** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R265: a citation of a removed statement warns, naming the file that cites it, and stays as written`.
  <!-- ail sdd.from: reference-citations -->

## R266

- **R266.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R266: a citation that names nothing in the guide warns and does not fail`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R266.2** (derived) document -> citations: integration test `src/references/reference-statement-override.test.ts` `R266: a citation that names no one place warns: %s`.
  <!-- ail sdd.from: reference-citations -->

## R267

- **R267.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R267, UC40: %s applies in its order, and the last one wins`.
  <!-- ail sdd.from: reference-laid-over -->

## R268

- **R268.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R268, R262: a plugin the list leaves out does not apply, and an import alone chooses nothing`.
  <!-- ail sdd.from: reference-laid-over -->
- **R268.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R268: a plugin the list leaves out applies when one on it brings it in`.
  <!-- ail sdd.from: reference-laid-over -->

## R269

- **R269.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R269: the opt-in comment holds the list too, and a file with nothing else is a selection`.
  <!-- ail sdd.from: reference-laid-over -->
- **R269.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R269: two sections of one file each apply at their own place, with the heading above and not its text`.
  <!-- ail sdd.from: reference-laid-over -->
- **R269.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R269: in a plugin’s file two sections of one file bring it in once`.
  <!-- ail sdd.from: reference-laid-over -->
- **R269.4** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R269: the highest list written builds the stack, over a lower list or a lower front matter extends`.
  <!-- ail sdd.from: reference-laid-over -->
- **R269.5** (derived) resolver -> list: integration test `src/references/reference-customize-statements.command.test.ts` `R269, reference/write R114: a plugin the picks leave out is recorded as declined beside the list, so a load is quiet`.
  <!-- ail sdd.from: reference-laid-over -->

## R270

- **R270.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R270, R290: %s repeats a file: the first place counts, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->
- **R270.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R270, R290: what the first place says is what applies`.
  <!-- ail sdd.from: reference-laid-over -->

## R271

- **R271.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R271: %s is skipped with a warning, and the rest stands`.
  <!-- ail sdd.from: reference-laid-over -->
- **R271.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R271: with no item left the list counts as not written, and the front matter extends counts`.
  <!-- ail sdd.from: reference-laid-over -->
- **R271.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R271: an item whose plugin is not installed is as a missing step`.
  <!-- ail sdd.from: reference-laid-over -->
- **R271.4** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R271: an item whose address names two sections is skipped with a warning`.
  <!-- ail sdd.from: reference-laid-over -->

## R272

- **R272.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R272: the older line keeps working, and the list counts over it, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->

## R273

- **R273.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R273: a statement the author has %s warns`.
  <!-- ail sdd.from: reference-statements -->

## R274

- **R274.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R274, R279: a statement the author changed, or no longer has, warns and does not fail`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R274.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R286: a removed statement the author changed, or no longer has, warns and does not fail`.
  <!-- ail sdd.from: reference-check-warnings -->

## R275

- **R275.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R275: a replacement that does not say what it was written over warns, with the value to add`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R275.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R275: so does one the author uses the ID of later, and one that adds a statement does not`.
  <!-- ail sdd.from: reference-check-warnings -->

## R276

- **R276.1** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R276: each statement it replaces says so, and one it adds does not`.
  <!-- ail sdd.from: reference-picks -->
- **R276.2** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R276: it corrects a value the body holds, and marks the right one of two sections that share an ID`.
  <!-- ail sdd.from: reference-picks -->
- **R276.3** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R276, R278: it records the author’s text, not what a user file made of it`.
  <!-- ail sdd.from: reference-picks -->

## R277

- **R277.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R277: a statement holds a seal of its own words beside what it was written over`.
  <!-- ail sdd.from: reference-statements -->

## R278

- **R278.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R278: a personal or managed change causes no warning, and a plugin between them does`.
  <!-- ail sdd.from: reference-statements -->
- **R278.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R278: it is the text with its citations as they were written`.
  <!-- ail sdd.from: reference-statements -->
- **R278.3** (derived) document -> statements: integration test `src/references/reference-customize-statements.command.test.ts` `R276, R278: it records the author’s text, not what a user file made of it`.
  <!-- ail sdd.from: reference-statements -->

## R279

- **R279.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R274, R279: a statement the author changed, or no longer has, warns and does not fail`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R279.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R279: one the author no longer has is added, with one warning; a removal removes nothing`.
  <!-- ail sdd.from: reference-statements -->

## R280

- **R280.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R280: the warning is not given for a managed or an installed plugin’s file, and is for a plugin’s source folder`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R280.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R280: a default a skill of that plugin ships counts as the plugin’s file (rare case)`.
  <!-- ail sdd.from: reference-check-warnings -->

## R281

- **R281.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R281: a mistake that stands whatever the files below hold fails in a file of the repository or the user`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R281.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R281: it only warns in a managed or an installed plugin’s file, and fails in the plugin’s source folder`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R281.3** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R281: it passes on what a change to a file below could cause alone`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R281.4** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R281: %s fails too`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R281.5** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R257, R281: it passes once the author %s a section under a title that the file merges with`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R281.6** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R281: it fails where %s sets another operation (%s) %s`.
  <!-- ail sdd.from: reference-check-warnings -->

## R282

- **R282.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R282: a valid seal stays valid when merging changed only a citation`.
  <!-- ail sdd.from: reference-statements -->
- **R282.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R282: a seal of a section does too`.
  <!-- ail sdd.from: reference-statements -->
- **R282.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R282: a broken one stays broken`.
  <!-- ail sdd.from: reference-statements -->
- **R282.4** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R282: one whose text an override changed is not made valid`.
  <!-- ail sdd.from: reference-statements -->

## R283

- **R283.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R283, R284: it says which file each statement came from, and names each one removed, with who removed it`.
  <!-- ail sdd.from: reference-statements -->
- **R283.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R283: a file that alone supplies the guide has its statements told too, and one that did not opt in has none`.
  <!-- ail sdd.from: reference-statements -->
- **R283.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R283: a nested statement is told too`.
  <!-- ail sdd.from: reference-statements -->
- **R283.4** (derived) document -> statements: integration test `src/references/reference-load.command.test.ts` `says which file each statement of a merged section came from, and which one was removed`.
  <!-- ail sdd.from: reference-statements -->

## R284

- **R284.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R283, R284: it says which file each statement came from, and names each one removed, with who removed it`.
  <!-- ail sdd.from: reference-statements -->
- **R284.2** (derived) document -> statements: integration test `src/references/reference-load.command.test.ts` `says which file each statement of a merged section came from, and which one was removed`.
  <!-- ail sdd.from: reference-statements -->

## R285

- **R285.1** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: a new file over a guide that has opted in holds the list, each pick with its merge operation`.
  <!-- ail sdd.from: reference-picks -->
- **R285.2** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: no-base stands where the pick asks for it, and a section is taken by its address`.
  <!-- ail sdd.from: reference-picks -->
- **R285.3** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: a guide that has not opted in, and a file that has not, take the front matter extends`.
  <!-- ail sdd.from: reference-picks -->
- **R285.4** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: a file that opts in by a comment holds the list there, by the short key it declares`.
  <!-- ail sdd.from: reference-picks -->
- **R285.5** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285, R288: a pick a list has no form for goes in the front matter: %s`.
  <!-- ail sdd.from: reference-picks -->
- **R285.6** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: --extends none removes the list, and the file when nothing else is left`.
  <!-- ail sdd.from: reference-picks -->
- **R285.7** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: a generated body given picks holds them in its list`.
  <!-- ail sdd.from: reference-picks -->
- **R285.8** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285: setting and removing the list leaves every other byte of a hand-written front matter`.
  <!-- ail sdd.from: reference-picks -->

## R286

- **R286.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R286: a removal warns so too, with one value for each ID in order`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R286.2** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R286: a removal says so too, with a value for each ID`.
  <!-- ail sdd.from: reference-picks -->
- **R286.3** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R286: a statement lost with the whole text of a section has no record`.
  <!-- ail sdd.from: reference-picks -->
- **R286.4** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R286: a removal is held against its text the same way`.
  <!-- ail sdd.from: reference-statements -->
- **R286.5** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R286: a removed statement the author changed, or no longer has, warns and does not fail`.
  <!-- ail sdd.from: reference-check-warnings -->

## R287

- **R287.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R287, R289: %s`.
  <!-- ail sdd.from: reference-laid-over -->
- **R287.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R287, R294: with no operation given the file’s own counts, so its replace drops everything below`.
  <!-- ail sdd.from: reference-laid-over -->
- **R287.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R287, R289: patch given to a file whose own operation is replace takes the place of its section only`.
  <!-- ail sdd.from: reference-laid-over -->

## R288

- **R288.1** (derived) customizer -> picks: integration test `src/references/reference-customize-statements.command.test.ts` `R285, R288: a pick a list has no form for goes in the front matter: %s`.
  <!-- ail sdd.from: reference-picks -->
- **R288.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R288, R289, R291: no-base leaves out what the plugin builds on, in either order with an operation`.
  <!-- ail sdd.from: reference-laid-over -->

## R289

- **R289.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R287, R289: %s`.
  <!-- ail sdd.from: reference-laid-over -->
- **R289.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R288, R289, R291: no-base leaves out what the plugin builds on, in either order with an operation`.
  <!-- ail sdd.from: reference-laid-over -->
- **R289.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R287, R289: patch given to a file whose own operation is replace takes the place of its section only`.
  <!-- ail sdd.from: reference-laid-over -->
- **R289.4** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R258, R289: base, %s over labelled statements`.
  <!-- ail sdd.from: reference-laid-over -->

## R290

- **R290.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R270, R290: %s repeats a file: the first place counts, with a warning`.
  <!-- ail sdd.from: reference-laid-over -->
- **R290.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R290: the other targets of a call with a repeat still apply`.
  <!-- ail sdd.from: reference-laid-over -->
- **R290.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R270, R290: what the first place says is what applies`.
  <!-- ail sdd.from: reference-laid-over -->

## R291

- **R291.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R288, R289, R291: no-base leaves out what the plugin builds on, in either order with an operation`.
  <!-- ail sdd.from: reference-laid-over -->
- **R291.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R291: a call with several targets is the same call for each`.
  <!-- ail sdd.from: reference-laid-over -->
- **R291.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R291, R292: %s warns and goes on`.
  <!-- ail sdd.from: reference-laid-over -->
- **R291.4** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R291: a merge operation holds beside no-base, in either order`.
  <!-- ail sdd.from: reference-laid-over -->

## R292

- **R292.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R291, R292: %s warns and goes on`.
  <!-- ail sdd.from: reference-laid-over -->

## R293

- **R293.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R293: an item that takes one section still brings in what its plugin builds on`.
  <!-- ail sdd.from: reference-laid-over -->
- **R293.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R293: a file the list names applies as listed, and the load warns of what another item would add`.
  <!-- ail sdd.from: reference-laid-over -->

## R294

- **R294.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R287, R294: with no operation given the file’s own counts, so its replace drops everything below`.
  <!-- ail sdd.from: reference-laid-over -->
- **R294.2** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R294: an operation given to a section wins over the author’s marker, and one given to the file does not`.
  <!-- ail sdd.from: reference-laid-over -->
- **R294.3** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R294: remove takes one section out of what is below`.
  <!-- ail sdd.from: reference-laid-over -->

## R295

- **R295.1** (derived) resolver -> sections: integration test `src/references/reference-project-sections.test.ts` `R295: a managed file merges with one statement by statement, and says nothing of what it does not hold`.
  <!-- ail sdd.from: reference-project-sections -->

## R297

- **R297.1** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R297: one written at the top level is added there, also when it stood in one the override replaces`.
  <!-- ail sdd.from: reference-statements -->
- **R297.2** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R297: a new one goes after the last statement and all it holds`.
  <!-- ail sdd.from: reference-statements -->
- **R297.3** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R297: a new one goes where the last one stood when none is left`.
  <!-- ail sdd.from: reference-statements -->
- **R297.4** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R297: one the override writes in another of its own stays there, unless the section below holds it elsewhere`.
  <!-- ail sdd.from: reference-statements -->
- **R297.5** (derived) document -> statements: integration test `src/references/reference-statement-override.test.ts` `R297: an ID the section below declares twice is replaced, and removed, at both places`.
  <!-- ail sdd.from: reference-statements -->

## R298

- **R298.1** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R298: it fails when one of the user’s and the repository’s files cites what another removes, not when a managed one does`.
  <!-- ail sdd.from: reference-check-warnings -->
- **R298.2** (derived) check -> warnings: integration test `src/references/reference-check.test.ts` `R265, R298: a plugin’s update never fails the check, and its own source folder does`.
  <!-- ail sdd.from: reference-check-warnings -->

## R299

- **R299.1** (derived) resolver -> list: integration test `src/references/reference-laid-over.test.ts` `R299: a skipped item does not list its file, which another item still brings in`.
  <!-- ail sdd.from: reference-laid-over -->
