---
implements:
  - ../../.agents/spec/instruction-model/README.md
  - ../../.agents/spec/instruction-model/imports/spec.md
tests:
  - short-keys.test.ts
  - asset-targets.test.ts
  - repeated-declaration.test.ts
  - short-key-changes.test.ts
  - ../references/reference-short-keys.test.ts
imports:
  instruction-model: ../../.agents/spec/instruction-model/README.md
  imports: ../../.agents/spec/instruction-model/imports/spec.md
metadata:
  ail: "1.0"
---

# Short keys: declarations in, what each key stands for out

## Intent

Reads the declarations of short keys an opted-in file writes in its front matter or its opt-in comment, and gives what
each target written with one names, in one place, so every reader of an edge or a mention follows the target and none
reads the key. Whether a declared file is there is asked through the lookup the caller passes.

- **E1** (induced) a target written with a short key the file declares, alone, with an address, or in a group or a range, in a `depends` or a mention, names what the target it stands for names: the edge or mention keeps the text as written, gives the key and the target it stands for, and takes its path, reference, and address from that target. A key declared nowhere in the file stands for nothing. For a URL, E7 says what it takes.
  <!-- ail sdd.from: imports#{R1, R10, R19, R23, R24}, instruction-model#K17 -->
- **E2** (induced) a short key wins over a file of the same name, and a path from the file's folder, such as `./ctl`, names the file.
  <!-- ail sdd.from: imports#R2 -->
- **E3** (induced) the model lists each declaration that can be used, in file order, with its key, its kind, its target as written, what the target names, the version of an implements, and the line it is written on. A declaration is no edge and no annotation key. A file that declares nothing has no such list.
  <!-- ail sdd.from: imports#{R12, R18}, instruction-model#K18 -->
- **E4** (induced) a declaration whose name is not letters, digits, and `-` that start with a letter is the problem `invalid-short-key`, in front matter and in the opt-in comment alike, and is not listed.
  <!-- ail sdd.from: imports#R3 -->
- **E5** (induced) a second declaration of a key, as an import or as an implements, is the problem `duplicate-short-key`, and the first one counts.
  <!-- ail sdd.from: imports#R4 -->
- **E6** (induced) a declaration that names no one whole target is the problem `invalid-declaration`: a value that is no string, an empty one, a list, a short key of the file, a file, reference, or asset with an address, or an asset whose name is no full file name. A comma separates a list, but in a URL it does only with whitespace after it, and is part of the URL otherwise, in front matter and in the opt-in comment. A use of its key is an edge or a mention that does not resolve, with the reason `unusable-short-key`.
  <!-- ail sdd.from: imports#{R6, R31} -->
- **E7** (induced) a declared URL may carry a fragment of any form. A use of its key names the URL as declared and keeps the address after the key beside it, in `address`, in a `depends`, in a mention, and in the syntax tree. The address is a letter, then letters, digits, `-`, `_`, or `.`, or one member of a group of them. In a group, a member with `..` is a range, and one that is no range is no address. Nothing looks for the address. In a `depends` any other address does not resolve, with the reason `invalid-url-address`, and the message says to write it in the declared URL with a key of its own, and for digits alone that an issue is named by its URL. In square brackets it is plain text, no mention and no hidden mention. A URL written in the `depends` itself is not read this way.
  <!-- ail sdd.from: imports#{R7, R32} -->
- **E8** (induced) a declared file the lookup does not find, or a declared asset the lookup of assets does not find, is the problem `missing-declared-file`, whether or not its key is used. The message says that a file is not there, or that an asset is not there or that more than one plugin holds it. With no lookup of its kind, and for a URL and a reference by name, nothing is looked for.
  <!-- ail sdd.from: imports#{R8, R9} -->
- **E9** (induced) a declaration of an asset by its full file name is listed, with no problem, and a use of its key names that asset.
  <!-- ail sdd.from: imports#R9 -->
- **E10** (induced) an import of a reference by name with a version is the problem `import-version`, and cannot be used. An `@` in a path or a URL is part of it.
  <!-- ail sdd.from: imports#R13 -->
- **E11** (induced) in a file that opts in through its front matter, the reference system's own `implements: <id>@<version>` with the key in quotes or not, is listed on its own line as an implements of `ref:<id>@<version>` with no key. Another value of that name is another tool's and is not read.
  <!-- ail sdd.from: imports#R14 -->
- **E12** (induced) a key with a dot in the opt-in comment that declares no short key is the problem `misplaced-tool-key`, which says to write it in a comment of its own, and is kept as a key.
  <!-- ail sdd.from: imports#R16 -->
- **E13** (induced) in a reference loaded by name, a path a short key stands for names no file: a use of it does not resolve, the declaration itself is not looked for, and a use of a key for a URL or a reference works.
  <!-- ail sdd.from: imports#R23 -->
- **E14** (induced) front matter that writes one declaration twice yields no model, even beside an opt-in comment. Front matter that cannot be read for another reason counts as none.
  <!-- ail sdd.from: imports#R5, instruction-model#R36 -->
- **E15** (induced) `findRepeatedDeclaration` answers the problem of a file whose front matter writes one declaration twice in `metadata`, with the line of the second one, whatever the name in the key is, an invalid or empty one included, and whatever the two values are, a list or a map included. It answers nothing for front matter that reads, that is unreadable for another reason, or that repeats such a key only inside a value. `checkInstructionFile` reports it as the only failing problem of an opted-in file, and `formatInstructionFile` refuses the file with it.
  <!-- ail sdd.from: imports#R5 -->
- **E16** (induced) Composing a reference lays the `metadata` of an upper layer over the lower one's, and a short key the upper layer declares takes the place of the lower one's, whether either is an import or an implements. Two declarations one layer writes stay two.
  <!-- ail sdd.from: imports#{R11, R4} -->
- **E17** (induced) When two layers opt in with the comment form, the opt-in comment of the composed text holds the declarations of both, the upper layer's where both declare a key: the upper layer's comment when its text replaces the lower one's, and the lower layer's, which stands first, when the texts are joined.
  <!-- ail sdd.from: imports#R11 -->
- **E18** (induced) When the composed document opts in by its front matter, the declarations a layer writes in an opt-in comment of its own count as front matter of that layer.
  <!-- ail sdd.from: imports#R11 -->
- **E19** (induced) A text whose layers declare nothing is composed as it was, also when its prose holds `imports.` or `implements.`.
  <!-- ail sdd.from: imports#R11 -->
- **E20** (induced) In a reference loaded by name, a use of a short key for a path is an edge that does not resolve, and an upper layer that declares the key for a reference makes the same use name that reference.
  <!-- ail sdd.from: imports#R23 -->
- **E21** (induced) One layer read by itself has only the short keys it declares: a use of another layer's is an edge to a file that is not there.
  <!-- ail sdd.from: imports#R24 -->
- **E22** (induced) Renaming, moving, splitting, or merging a declaration changes the address of each use written with a short key that names it, in the file and in each named file, in either form of declaration, and keeps the short key as written.
  <!-- ail sdd.from: imports#R15 -->
- **E23** (induced) Deleting a declaration is refused while a use written with a short key names it, and tracing it lists each such use as written, with its file and line. A key of the same name that a file declares for another target is no use of it.
  <!-- ail sdd.from: imports#R15 -->
- **E24** (induced) `formatInstructionFile` keeps each declaration and each use as written, and a comment before the first heading that holds a key with a dot and is not the opt-in comment stays a comment of its own, in canonical form, in its place, with one blank line between it and a heading. Any other comment there is merged into the opt-in comment.
  <!-- ail sdd.from: imports#R22 -->
- **E25** (induced) `proposeInstructionInit` proposes no dependency for a link when a dependency of the section names the link's file as a whole, or the same address of it, through a short key, and never proposes a declaration. A link names a file and never a short key: one to a file with the name of a short key is proposed with `./` in front, and a dependency on the key covers it only when the key stands for that file. A target is proposed once, also when two links are written with it.
  <!-- ail sdd.from: imports#{R20, R1, R2} -->
- **E26** (induced) In the syntax tree, a target written with a short key gives what the key stands for with the address, whole and split into its parts, and the front matter node gives each declaration with the ranges of its key and value. For a URL it gives the URL as declared and the address beside it, each member of a group included.
  <!-- ail sdd.from: imports#{R18, R19, R7} -->
- **E27** (induced) A function that reads the declarations of a file, to find, trace, rename, move, split, merge, delete, or annotate one, or to write an approved change to a section, answers `repeated-declaration` for a file whose front matter writes a declaration twice, with the file's path, the line, and the message, and never `not-opted-in`. A proposal to opt such a file in is blocked with the same message.
  <!-- ail sdd.from: imports#R5 -->
- **E28** (induced) A trace or a change that is given other files is refused with `repeated-declaration`, naming the first of them whose front matter writes a declaration twice, since its uses cannot be read. Another file that does not opt in is passed over.
  <!-- ail sdd.from: imports#{R5, R15, R30} -->
- **E29** (induced) When one layer's opt-in comment declares a key twice, the composed document takes the first declaration.
  <!-- ail sdd.from: imports#{R4, R11} -->
- **E30** (induced) When an upper layer's opt-in comment takes the place of a lower one, a layer that patches keeps each lower declaration whose key it does not declare, and a layer that replaces keeps none.
  <!-- ail sdd.from: imports#R28 -->
- **E31** (induced) A use of a key whose declaration cannot be used is an `unresolved-edge` or an `unresolved-mention` problem that says so, beside the problem of the declaration.
  <!-- ail sdd.from: imports#R26 -->
- **E32** (induced) The version of an implements declaration of a reference by name is a whole number. One with any other version is `invalid-declaration` and is not listed.
  <!-- ail sdd.from: imports#{R13, R29} -->
- **E33** (induced) The address form of E7 holds only for a key whose declaration names a URL and can be used. After any other key, one that cannot be used included, square brackets hold a mention only when the address has the form a path takes, and any other text is plain.
  <!-- ail sdd.from: imports#{R33, R26} -->

## Decision graph

The graph shows the statements about short keys.

```mermaid
flowchart TD
  A[a declaration, or a target of an opted-in file] --> D{what holds}
  D -->|"E1: a target's name is a declared key"| O1([what the declared target names])
  D -->|"E2: a file has the key's name"| O2([the key wins])
  D -->|"E3: a declaration can be used"| O3([listed in the model])
  D -->|"E4: its name is no short key"| O4([invalid-short-key])
  D -->|"E5: its key is declared already"| O5([duplicate-short-key])
  D -->|"E6: it names no one whole target"| O6([invalid-declaration])
  D -->|"E7: it names a URL"| O7([the URL as declared, with a name beside it; any other address fails, or is plain text in brackets])
  D -->|"E8: its file is not there"| O8([missing-declared-file])
  D -->|"E9: it names an asset"| O9([listed, and a use of its key names it])
  D -->|"E10: an import names a version"| O10([import-version])
  D -->|"E11: the reference system's line says it"| O11([an implements without a key])
  D -->|"E12: the opt-in comment holds a tool's key"| O12([misplaced-tool-key])
  D -->|"E13: the file is a reference loaded by name"| O13([a path names no file])
  D -->|"E14: the front matter writes it twice"| O14([no model])
  D -->|"E15: front matter writes one declaration twice"| O15([a repeated-declaration problem on the second line])
  D -->|"E16: two layers declare a key in front matter"| O16([the upper one alone])
  D -->|"E17: two layers declare in the comment form"| O17([one comment with one set])
  D -->|"E18: one layer declares in front matter and one in the comment"| O18([both count, by layer])
  D -->|"E19: no layer declares a key"| O19([the text is unchanged])
  D -->|"E20: a composed reference declares a key for a path"| O20([the use does not resolve])
  D -->|"E21: one layer is read by itself"| O21([another layer's key names nothing])
  D -->|"E22: a declaration a use names is changed"| O22([the address changes and the key stays])
  D -->|"E23: a declaration a use names is deleted or traced"| O23([each use is listed])
  D -->|"E24: a file with short keys or a tool comment is formatted"| O24([both stay as written, apart])
  D -->|"E25: a dependency covers a link through a short key"| O25([nothing is proposed for it])
  D -->|"E26: a syntax tree is read"| O26([it gives what each key stands for])
  D -->|"E27: a function needs the model of such a file"| O27([repeated-declaration, with the file and the line])
  D -->|"E28: another named file is such a file"| O28([refused, naming that file])
  D -->|"E29: one layer's comment declares a key twice"| O29([the first one])
  D -->|"E30: an upper comment takes the place of a lower one"| O30([patch keeps the other keys, replace keeps none])
  D -->|"E31: a use names a key whose declaration cannot be used"| O31([both are reported])
  D -->|"E32: an implements names a version"| O32([a whole number is kept, any other is invalid-declaration])
  D -->|"E33: a use has a key that names no usable URL"| O33([only the address of a path is read])
```
