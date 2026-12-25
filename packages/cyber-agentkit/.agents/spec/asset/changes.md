# Changes

The record of the statements of `README.md` and `realization.md` (parent R292).

## N1

Record before 2026-12-23: (approved, the Council 2026-12-23, cyber-agentkit#744 Q6 O10: "for the 39 non-goals, review them and mark as approved if they are still valid")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#744 Q6 O10; added sdd.decided-by cyber-agentkit#744 Q6; added sdd.decided-by cyber-agentkit#744 O10.

## N5

Record before 2026-12-23: (approved, the Council 2026-12-23, cyber-agentkit#744 Q6 O10: "for the 39 non-goals, review them and mark as approved if they are still valid")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#744 Q6 O10; added sdd.decided-by cyber-agentkit#744 Q6; added sdd.decided-by cyber-agentkit#744 O10.

## N2

Record before 2026-12-23: (assumed)

Reworded for cyber-agentkit#744, evidence: a call by name reads the `assets/` folders R8 lists. It read: "Reading anything outside the skill's `assets/` folder."

Spec judge, second round, cyber-agentkit#798: the words also ruled out reading the file `--from` names, which R2 allows. Updated through the command: text.

## N3

Record before 2026-12-23: (approved, the Council 2026-12-23, cyber-agentkit#744 Q6 O10: "for the 39 non-goals, review them and mark as approved if they are still valid")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#744 Q6 O10; added sdd.decided-by cyber-agentkit#744 Q6; added sdd.decided-by cyber-agentkit#744 O10.

Changed on 2026-12-23 by the Council's decision (cyber-agentkit#807), relayed by the coordinating session: the Council answered "yes to all" to its proposal of this text, as an exception for the not-utf8 warning of R102. It stays approved. Updated through the command: text; added sdd.decided-by cyber-agentkit#807.

## N4

Record before 2026-12-23: (approved, the Council 2026-12-23, cyber-agentkit#744 Q6 O10: "for the 39 non-goals, review them and mark as approved if they are still valid")

Spec-integrity unit 8c, the decisions of sdd.from move to sdd.decided-by. Updated through the command: removed sdd.from cyber-agentkit#744 Q6 O10; added sdd.decided-by cyber-agentkit#744 Q6; added sdd.decided-by cyber-agentkit#744 O10.

## K1

Record before 2026-12-23: (assumed)

## K3

Record before 2026-12-23: (assumed)

Spec judge, cyber-agentkit#798: how the resolver reads folders is not the design's to say, and `create --copy` finds its source by name too. Updated through the command: text.

Cold review of cyber-agentkit#807: these warnings are not those of reference. Updated through the command: text.

## K4

Record before 2026-12-23: (assumed)

cyber-agentkit#798: `<name>.<ext>` left out, since a full file name finds a file too. Updated through the command: text.

Spec judge, cyber-agentkit#798: R8 is the one home of the folders and their order, and R9 of the missing `.default` marker. Updated through the command: text.

## K5

Record before 2026-12-23: (assumed)

## K6

Record before 2026-12-23: (assumed)

## K2

Record before 2026-12-23: (assumed)

## UC1.1

Record before 2026-12-23: (assumed)

Spec judge of the final text, cyber-agentkit#798, from what the code does: R5 asks this of a write only, and `list` and `show` read an installed skill. Updated through the command: text.

## UC1.2

Record before 2026-12-23: (assumed)

## UC1.3

Record before 2026-12-23: (assumed)

## UC1.4

Record before 2026-12-23: (assumed)

## UC1.5

Record before 2026-12-23: (assumed)

## UC1.6

Record before 2026-12-23: (assumed)

Spec judge of the final text, cyber-agentkit#798, from what the code does: a link that stays inside had two readings. Updated through the command: text.

Reconcile of the fix for writes through links, induced from src/assets/skill-assets.ts (writeAsset, deleteAsset): dangling targets, assets/ leading out of the repository, and create through a link. Updated through the command: state assumed to induced; text; added sdd.from src/assets/skill-assets.ts.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; removed sdd.from src/assets/skill-assets.ts.

## UC2.1

Record before 2026-12-23: (assumed)

Spec judge of the final text, cyber-agentkit#798, from what the code does: the plugins and the default are tiers too (K4). Updated through the command: text.

## UC2.5

Record before 2026-12-23: (assumed)

cyber-agentkit#798: the copy keeps the source's file name, which for a full file name is the name asked. Updated through the command: text.

## UC2.3

Record before 2026-12-23: (assumed)

Spec judge, cyber-agentkit#798: `--clear` with no selection had no outcome. Updated through the command: text.

## UC2.4

Record before 2026-12-23: (assumed)

## UC2.2

Record before 2026-12-23: (assumed)

cyber-agentkit#798: references refuse a name with an extension; assets take it. Updated through the command: text.

## R1

Record before 2026-12-23: (induced, UC1)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge, cyber-agentkit#798: the field names are an encoding. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: a link that stays inside `assets/` had two readings. Updated through the command: text.

## R2

Record before 2026-12-23: (induced, UC1.2, UC1.6)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge, cyber-agentkit#798: `select` and `create --copy` write the project or user folder. Updated through the command: text.

Reconcile of the fix for writes through links: induced from src/assets/skill-assets.ts (guard, guardFolder). Updated through the command: text.

Induced from src/assets/skill-assets.ts (guard, guardFolder). Updated through the command: added sdd.from src/assets/skill-assets.ts.

Cold review of the fix for writes through links: the text said more, or less, than the code does. show and list follow a linked assets/ folder. Updated through the command: text.

Second round of the fix for writes through links: refusals of looping links and dangling selection links. Updated through the command: text.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; removed sdd.from src/assets/skill-assets.ts.

## R3

Record before 2026-12-23: (induced, UC1)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge, cyber-agentkit#798: says which operation makes a folder, and leaves `create --copy` to R80. Updated through the command: text.

## R4

Record before 2026-12-23: (induced, UC1)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

## R5

Record before 2026-12-23: (induced, UC1.1)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge, cyber-agentkit#798: a by-name write goes to the project or user folder. Updated through the command: text.

## R6

Record before 2026-12-23: (induced, UC1.3, UC1.4, UC1.5)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge, cyber-agentkit#798: the exit numbers and the stream are an encoding. Updated through the command: text.

Spec judge, second round, cyber-agentkit#798: its trace names UC1.7, and its sources now do. Updated through the command: added sdd.from UC1.7.

Spec judge of the final text, cyber-agentkit#798, from what the code does: the refusals of `select` and `create --copy` had no criterion. Updated through the command: text; added sdd.from UC2.3; added sdd.from UC2.5.

## R8

Record before 2026-12-23: (induced, UC2)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge, cyber-agentkit#798: the order was only in UC2, and R81 and R82 rest on it. Updated through the command: text.

Spec judge, second round, cyber-agentkit#798: outside a repository the walk had two readings. Updated through the command: text.

## R9

Record before 2026-12-23: (induced, UC2)

cyber-agentkit#798: `assets/<name>.<ext>` became the skill's own file, since a full file name finds one too. The use case is written at its end. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: whether `x.default` is a name had two readings. Updated through the command: text.

## R10

Record before 2026-12-23: (induced, UC2)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

## R80

Record before 2026-12-23: (induced, UC2.5)

cyber-agentkit#798: says what blocks a copy for each kind of name. The refusal code left the design spec: the actor needs a distinct cause, not that one word. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: which folder is written, and the refusal of a source, were not stated. Updated through the command: text.

Reconcile of the fix for writes through links: induced from src/assets/copy-asset.ts and src/assets/skill-assets.ts (tierFileLocation): links on the way to the destination. Updated through the command: text.

Induced from src/assets/copy-asset.ts and src/assets/skill-assets.ts (tierFileLocation). Updated through the command: added sdd.from src/assets/copy-asset.ts.

Cold review of the fix for writes through links: the text said more, or less, than the code does. Updated through the command: text.

Second round of the fix for writes through links: refusals of looping links and dangling selection links. Updated through the command: text.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from copy-asset; removed sdd.from src/assets/copy-asset.ts.

## R11

Record before 2026-12-23: (induced, UC2)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

## R78

Record before 2026-12-23: (induced, UC2.1)

The use case it serves is written at its end, as the current layout asks. No other change. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: the plugins and the default are tiers too (K4). Updated through the command: text.

Cold review of cyber-agentkit#807: R100 offers no empty option. Updated through the command: text.

## R79

Record before 2026-12-23: (induced, UC2.3, UC2.4)

cyber-agentkit#798: the file's name is K5's to say. The use cases are written at its end. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: which folder is written, a selection against a file, and `--clear` were not stated. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: an ignored selection above a valid one had two readings. Updated through the command: text.

Reconcile of the fix for writes through links: induced from src/assets/select-asset.ts and src/assets/skill-assets.ts (tierFileLocation): links on the way to the selection file. Updated through the command: text.

Induced from src/assets/select-asset.ts and src/assets/skill-assets.ts (tierFileLocation). Updated through the command: added sdd.from src/assets/select-asset.ts.

Cold review of the fix for writes through links: the text said more, or less, than the code does. Updated through the command: text.

Second round of the fix for writes through links: refusals of looping links and dangling selection links. Updated through the command: text.

The dangling-link refusal moved to R98, to keep the criterion short. Updated through the command: text.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from select-asset; removed sdd.from src/assets/select-asset.ts.

## K7

From the Council, cyber-agentkit#795 P1, revised: an asset is named by its full file name, because an extension is needed to separate `x.bat` and `x.json`.

## K8

From the code: the extensions the resolver tries, in their order.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from asset-name; removed sdd.from src/assets/asset-name.ts; imports entry asset-name.

## K9

Assumed in the session on cyber-agentkit#798: the Council decided that the exact file wins (Q11 O31) and that bare names keep working; how that holds across tiers and for one plugin was not asked.

Spec judge of the final text, cyber-agentkit#798, from what the code does: R89 says a selection file is never one. Updated through the command: text.

## UC2.6

cyber-agentkit#798, Notes: for a binary asset, loading by name should give the path and not the content.

## R81

From the Council, cyber-agentkit#795 P1, revised: an asset is named by its full file name, and an override must have the same file name.

## R82

From the Council, cyber-agentkit#795 P1, revised: bare names keep working in the asset loader.

Spec judge, cyber-agentkit#798: "what it gave before" cannot be decided from the text. The behavior is the one that stood. Updated through the command: text.

Spec judge, second round, cyber-agentkit#798: holds only what the Council decided; how a bare name finds its file moved to a statement of its own. Updated through the command: text.

Spec judge, third round, cyber-agentkit#798: points to R92, so the statement can be decided from the spec. What the Council decided is unchanged. Updated through the command: text.

## R83

From the Council, cyber-agentkit#798 Q11 O31: the exact file name wins.

## R84

Assumed in the session on cyber-agentkit#798, as K9.

## R85

cyber-agentkit#798, Notes. A file is binary by the same test `show` uses (UC1.4).

## R86

Assumed in the session on cyber-agentkit#798: before, a script or an image was never listed.

Spec judge, cyber-agentkit#798: the three cases left out a file passed over for one in a higher tier. Updated through the command: text.

Spec judge, second round, cyber-agentkit#798: an ambiguous name, and a name such as `x` when only `x.bat` exists, could be read two ways. Updated through the command: text.

Spec judge, third round, cyber-agentkit#798: says that an ambiguous name is listed. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: an ambiguous full file name had two readings. Updated through the command: text.

## R87

Assumed in the session on cyber-agentkit#798.

Spec judge of the final text, cyber-agentkit#798, from what the code does: R8 names several project folders. Updated through the command: text.

## R88

Assumed in the session on cyber-agentkit#798: the two names can stand for different files.

## R89

Assumed in the session on cyber-agentkit#798, from K5: a selection is not an asset.

## R90

Assumed in the session on cyber-agentkit#798: `_` is common in file names, and a bare name does not take it.

Spec judge, cyber-agentkit#798: the qualified form was refused by the words. Updated through the command: text.

## R91

This was R7, which had no state and no trace. It has both since cyber-agentkit#798, under a new ID, since a removed ID is not used again. Its words did not change.

Spec judge, cyber-agentkit#798: the skill's `assets/` is itself a tier, and R2 says what a by-path operation touches. Updated through the command: text.

## K10

Spec judge, cyber-agentkit#798: UC1.4 and R85 had no test of it. It is the one `show` uses.

## N6

Spec judge, cyber-agentkit#798: R86 would have listed names that cannot be loaded.

## UC1.7

Spec judge, cyber-agentkit#798: this path had no extension.

## R92

Spec judge, second round, cyber-agentkit#798: from the code, `readContribution` and `candidateFiles`; it was part of R82.

Reconcile of cyber-agentkit#798 from src/assets/resolve-asset.ts: a tier file with nothing but white space gives way to a lower tier for a bare name, which the statement did not say. The behavior predates the change. Added the last sentence. Updated through the command: text.

Cold review of the Reconcile: the sentence did not define empty, nor say what happens to the folder's other files or when nothing is below. From src/assets/resolve-asset.ts. Updated through the command: text.

Spec judge of the final text, cyber-agentkit#798, from what the code does: an empty file in one of two plugins had two readings. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-asset; removed sdd.from src/assets/resolve-asset.ts; imports entry resolve-asset.

## R6.1

Induced from asset-command by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R79.1

Induced from select-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R79.2

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R80.1

Induced from copy-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R80.2

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R81.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R81.2

Induced from asset-name by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R82.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R82.2

Induced from asset-name by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R83.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R83.2

Induced from asset-name by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R84.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R85.1

Induced from asset-resolve-command by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R85.2

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R85.3

Induced from asset-name by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R86.1

Induced from asset-catalog by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R86.2

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R87.1

Induced from asset-where by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R87.2

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R88.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R89.1

Induced from asset-name by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R90.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R90.2

Induced from asset-name by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R92.1

Induced from resolve-asset by the Write of cyber-agentkit#798: the edge follows how the code is split.

## R86.3

Induced from asset-resolve-command: `asset names` reads the skill's own files through `--default`.

## R93

Induced from src/assets/asset.command.ts by the Reconcile of cyber-agentkit#798: the file was read as text, which corrupted a binary file.

Cites the source file it was induced from. Updated through the command: added sdd.from src/assets/asset.command.ts.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from asset-command; removed sdd.from src/assets/asset.command.ts; imports entry asset-command.

## R93.1

Induced from asset-command: the edge follows how the code is split.

## R94

Induced by the Reconcile of cyber-agentkit#798: R92 passes an empty file over, and nothing on this rung said a full file name differs. R81 is directed, so it is not edited.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-asset; removed sdd.from src/assets/resolve-asset.ts.

## R94.1

Induced from resolve-asset: the edge follows how the code is split.

## R94.2

Induced from asset-resolve-command: the edge follows how the code is split.

## R95

Spec judge of the final text, cyber-agentkit#798, from what the code does: nothing said whether a tier file answers over a qualified name.

Spec judge of the final text, cyber-agentkit#798, from what the code does: a plugin without the file had two readings. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from resolve-asset; removed sdd.from src/assets/resolve-asset.ts.

## UC2.7

Spec judge of the final text, cyber-agentkit#798, from what the code does: this path had no extension.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from select-asset; added sdd.from copy-asset; removed sdd.from src/assets/select-asset.ts; removed sdd.from src/assets/copy-asset.ts; imports entry select-asset; imports entry copy-asset.

## R95.1

Induced from resolve-asset: the edge follows how the code is split.

## R2.1

Induced from skill-assets: the edge follows how the code is split.

## R2.2

Induced from link-location: the edge follows how the code is split.

## R79.3

Induced from link-location: the edge follows how the code is split.

## R80.3

Induced from link-location: the edge follows how the code is split.

## N7

Second round of the fix for writes through links, after a cold review: induced from the code.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

Final round of the fix for writes through links, after a re-review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; added sdd.from link-location; removed sdd.from src/assets/skill-assets.ts; removed sdd.from src/assets/link-location.ts; imports entry skill-assets; imports entry link-location.

## UC2.8

Second round of the fix for writes through links, after a cold review: induced from the code.

Final round of the fix for writes through links, after a re-review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; added sdd.from select-asset; removed sdd.from src/assets/skill-assets.ts; removed sdd.from src/assets/select-asset.ts.

## R96

Second round of the fix for writes through links, after a cold review: induced from the code.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; added sdd.from link-location; removed sdd.from src/assets/skill-assets.ts; removed sdd.from src/assets/link-location.ts.

## R97

Second round of the fix for writes through links, after a cold review: induced from the code.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

One simple rule for tool folders at any depth. Updated through the command: text.

Final round of the fix for writes through links, after a re-review. Updated through the command: text.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; added sdd.from copy-asset; removed sdd.from src/assets/skill-assets.ts; removed sdd.from src/assets/copy-asset.ts.

## R96.1

Induced from skill-assets: the edge follows how the code is split.

## R97.1

Induced from skill-assets: the edge follows how the code is split.

## R97.2

Induced from select-asset: the edge follows how the code is split.

## R97.3

Induced from copy-asset: the edge follows how the code is split.

## R97.4

Induced from link-location: the edge follows how the code is split.

## R98

Second round of the fix for writes through links: induced from the code.

The dangling link is found by link-location. Updated through the command: added sdd.from src/assets/link-location.ts.

Third round of the fix for writes through links, after a cold review. Updated through the command: text.

Final round of the fix for writes through links, after a re-review. Updated through the command: text.

A by-path create follows the same rule. Updated through the command: added sdd.from src/assets/skill-assets.ts.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from select-asset; added sdd.from link-location; added sdd.from skill-assets; removed sdd.from src/assets/select-asset.ts; removed sdd.from src/assets/link-location.ts; removed sdd.from src/assets/skill-assets.ts.

## R98.1

Induced from select-asset: the edge follows how the code is split.

## K11

Third round of the fix for writes through links, after a cold review.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; removed sdd.from src/assets/skill-assets.ts.

## R99

Third round of the fix for writes through links, after a cold review.

The selection follows the same rule. Updated through the command: added sdd.from src/assets/select-asset.ts.

Spec-integrity unit 8d, the references are written as keyed items. Updated through the command: added sdd.from skill-assets; added sdd.from select-asset; removed sdd.from src/assets/skill-assets.ts; removed sdd.from src/assets/select-asset.ts.

## R98.2

Induced from skill-assets: the edge follows how the code is split.

## R99.1

Induced from select-asset: the edge follows how the code is split.

## R99.2

Induced from copy-asset: the edge follows how the code is split.

## R100

cyber-agentkit#807: selecting a plugin whose file is empty was accepted, and the name then went missing.

Cold review of cyber-agentkit#807: the ambiguous answer offered options `select` refuses. Updated through the command: text.

## R101

cyber-agentkit#807: a selection already on disk may name an empty file.

Cold review of cyber-agentkit#807: "answers no differently" was unclear. Updated through the command: text.

## R100.1

Induced from select-asset: the edge follows how the code is split.

## R100.2

Induced from resolve-asset: the edge follows how the code is split.

Cold review of cyber-agentkit#807: added the test of the new behavior. Updated through the command: text.

## R101.1

Induced from resolve-asset: the edge follows how the code is split.

## R102

cyber-agentkit#807: a Latin-1 file lost characters and nothing said so.

Cold review of cyber-agentkit#807: cites the extension for it. Updated through the command: text.

## R102.1

Induced from asset-resolve-command: the edge follows how the code is split.

Updated: the test file is asset-resolve.command.test.ts (cyber-agentkit#807). Updated through the command: text.

## R102.2

Induced from resolve-asset: the edge follows how the code is split.

## R103

cyber-agentkit#807: after `select`, the message named `default` while the project file answered.

Cold review of cyber-agentkit#807: the message listed the whole stack and the warnings were dropped. Updated through the command: text.

## R103.1

Induced from asset-command: the edge follows how the code is split.

Updated: the test file is asset.command.test.ts (cyber-agentkit#807). Updated through the command: text.

Cold review of cyber-agentkit#807: added the test of the new behavior. Updated through the command: text.

## R104

cyber-agentkit#807: the `default-in-tier` warning pointed to the references folder, which no by-name asset call reads (R91).

Cold review of cyber-agentkit#807: the statement did not say when the warning is raised. Updated through the command: text.

## R104.1

Induced from resolve-asset: the edge follows how the code is split.

## UC2.9

Cold review of cyber-agentkit#807: the use case had no extension for this.

## UC2.10

Cold review of cyber-agentkit#807: the use case had no extension for this.

## R100.3

Induced from asset-catalog: the edge follows how the code is split.

## R100.4

Induced from asset-resolve-command: the edge follows how the code is split.

## R100.5

Induced from asset-catalog: the edge follows how the code is split.

## UC1

No entry was written for this use case before 2026-12-24, and no earlier record of it exists. Git holds it from commit 934184c55 (2026-10-21). Its heading first had a state in commit bfc37ed0c (2026-12-24): (induced), annotated `ail sdd.from: skill-assets`.

## UC2

No entry was written for this use case before 2026-12-24, and no earlier record of it exists. Git holds it from commit 60d922444 (2026-10-22). Its heading first had a state in commit bfc37ed0c (2026-12-24): (induced), annotated `ail sdd.from: select-asset, copy-asset, skill-assets`.
