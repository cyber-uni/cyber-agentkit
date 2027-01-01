# cyber-agentkit

## 3.11.0

### Minor Changes

- 6d58dce: Keep every `skill test` run from stopping the machine, whatever its case declares. `shutdown`, `reboot`, `poweroff`, `halt`, the `systemctl` verbs that power off, restart, or suspend, and PowerShell's `Stop-Computer` and `Restart-Computer` are refused in a run, also through `sudo` and with `--sandbox folder-only`, unless the case stubs them. The sandbox also hides the programs themselves. On WSL a run can no longer start Windows programs or read the Windows drives.
- 731aa84: `skill test` and `instruction compare` on Codex now say when your global `AGENTS.md` reached every run, in the report and in the saved result (`leaks`), and only when you have one. With `CODEX_API_KEY` or `CODEX_ACCESS_TOKEN` set, each run starts from an empty Codex folder, so that file stays out. Before the first run the test asks `codex login status`, with no model call, and stops with `error: login:` when a run would not be logged in. `headlessInvocation('codex').isolation` names the files behind the leak (`leakFiles`), the login check (`login.status`), and the sign-in command (`login.signIn`); `login.passEnv` no longer lists `OPENAI_API_KEY`, which `codex exec` does not read as a login.
- abdf6c3: Let a skill declare its effects outside its own files with `metadata.effects`, such as `system:power`. `skill check` then warns when an effect does not go through one script with an override or dry-run switch, and when an eval case neither stubs it nor is marked `effects: outside` or the new `effects: none`. It also warns when a script powers the machine off, publishes, or merges and the skill does not declare it. `skill test` refuses to run a skill that declares a `system:` effect without the sandbox. A skill that declares nothing is checked as before.
- 3031a7b: Add `cyber-agentkit exec <pkg>@<range>`, and `execPackage()` from `cyber-agentkit/exec`, to run a package's command from a copy this machine has installed. It looks in `node_modules`, in npm's global folder, and in the plugins of every harness, so a session can run a package that only another harness has as a plugin, with nothing on `PATH`. With no match it runs `npx`, or with `--local-only` exits 127 and downloads nothing.
- 141f0dc: Ask what a word of an instruction file means: `explainInstructionWord` answers it for a key, a state, or the version, with a link to its documentation. The `instruction check` warning `unrecorded-source` now shows how to add the source, and `unsealed-section` says to seal once the owner has confirmed the text.
- 1e26236: Add `cyber-agentkit instruction uninstall <name>`, which takes out what `instruction install` added and nothing else, and `cyber-agentkit instruction list`, which shows what is installed and what is out of date. `instruction install --as section` now records what it wrote in `.agents/instructions/<name>.sections.json`.
- 89088ea: `skill test` and `instruction compare` can drive Copilot CLI, Gemini CLI, and Qwen Code: `--harness copilot-cli`, `gemini-cli`, or `qwen-code`. Each run starts from an empty config folder, so it takes its login only from a variable, such as `GH_TOKEN`, `GEMINI_API_KEY`, or `OPENAI_API_KEY`; without one the test stops with `error: login:`. `headlessInvocation()` declares the `isolation` of the three, with the new `login.store` value `'env'`. Cursor is still refused, now with the reason, in `isolationGap` too: its output is not verified to show that a skill was used.
- 4ff1157: Warn in `skill check` when a skill's script names a path that holds on one machine only, such as `/home/<user>`, `/Users/<user>`, `/mnt/c`, or `C:\Windows` (`POR-1`). A skill with no such path is reported as before.
- a6c4db5: `headlessInvocation` and `headlessCommand` now cover OpenCode, Kilo Code, Cline, Crush, OpenHands, and the
  Auggie CLI, which they reported as `unknown`. So `installedHarnesses` also reports the ones on `PATH`.
  `modelFlag` is now optional: OpenHands takes no model on the command line, and `headlessCommand` throws when
  given one.
- f5ef8a3: `referencePlace` is exported: it tells which reference a Markdown file contributes to, and from which tier, by the folder it sits in. Pass it to `renameInstructionIdAcross` and the other functions that change several files, so that an override follows the file it is laid over, as the commands do.
- 0d8975e: `skill test --compare <folder or git revision>` runs another version of the skill beside the working copy in the same session, with their runs mixed in time, and reports whether the skill improved, worsened, or is inconclusive against it. The estimate counts the runs of both versions.
- 28efd33: `skill test` and `skill report` show each model's own score and case results side by side when two models ran the same case. There is no score, pass, or verdict across models.
  
  The expected result keeps one entry per model for a case, named by the model that ran, with the other models' entries under `otherModels`. A run is compared with its own model's entries, and a baseline is reused only for the model it was recorded on. Expected results from before are read as they are.
- aa35a90: `skill test` says whether the skill improved, worsened, or is inconclusive against the result it is compared with. It applies an exact two-sided sign test over the cases whose pass rate differs, needs at least 6 of them, and gives each model a verdict of its own. The saved result holds it as `comparison`.
  
  A case listed under `moved` is marked `inconclusive` when its own runs are too few to show a change. Which cases pass, and the exit code, do not change.
- 1d78b0d: `instruction check` warns when a state is written in a heading, as in `### **UC1** (assumed) — Title`, with the new problem `state-in-heading`. A state there was never read, and nothing said so. Write it alone on its own line under the heading. The warning fails the check only with `--strict`.
- 71c9767: Let an eval case replace commands with `stubs: { commands: [...] }`, so `skill test` runs a skill that ends in a system effect without the effect. Each run finds a stand-in for the command first on `PATH`, which records the call and does nothing. The new checks `command-called` and `command-not-called` decide a criterion from the recorded calls: the arguments, the count, and whether the call came after a file was written. The `plugin-eval` backend does not run such a case.

### Patch Changes

- 15336c8: The `ail` skill's argument hint and command table now show that `check` takes several instruction files and folders, and `--strict`. They showed one file, though `check` already took more.
- 57b6d7b: Run the stub of a forked skill on a subagent. `skill test` dropped `context: fork` from a stub, so it ran inline and its caller saw the reply as something it had written itself, where the real skill returns a tool result. The stub now keeps `context`, and `agent` unless the stub runs its reply script. It also drops `disallowed-tools`, which could stop that script.
- 5141ca8: Reading references no longer runs a command that a repository's own Git configuration names as its file watcher (`core.fsmonitor`), so it is safe in a repository you have not vouched for.
- 6b95c32: The notes of `instruction install --as hook` say what real sessions showed: `claude -p` runs a project hook in an
  untrusted folder, `codex exec` skips an untrusted hook without saying so, and Copilot CLI does not run the hook again
  after `/compact`.
- beaa31d: Stop reporting an eval case marked `effects: outside` as stale. `skill test` never runs such a case, so `skill check` (VER-18) no longer warns about it, `skill test` and its estimate no longer count it as stale, and `skill structure` leaves it out of the cases an edit makes stale. The test still names it as skipped.
- 9a11a4e: The place of a state with qualifiers, such as `(decided, beta)`, is right. `stateRange` pointed at the start of the line instead.

## 3.10.0

### Minor Changes

- ac41960: Add `cyber-agentkit/content-hash`: `hashFile()`, `hashFolder()`, and `hashFileContent()` give a SHA-256 of a file or folder that is the same on any checkout of a commit, whatever line endings git wrote. For a text file with LF endings it is the plain SHA-256. It imports only Node's own modules, so a skill can bundle it.

### Patch Changes

- 91a401a: A skill eval no longer passes your git variables, such as `GIT_CONFIG_GLOBAL` or `GIT_DIR`, to a case's setup script or to the agent under test. Their `git config --global` uses the run's own home.
  
  This also changes runs for people who set none of those variables. The git the eval runs itself, to build each case's repository, no longer reads your global git config: your global ignore file, `core.autocrlf`, commit hooks, `init.templateDir`, and filters no longer shape that repository. Each case's repository now starts on `main`, whatever `init.defaultBranch` says.

## 3.9.0

### Minor Changes

- 83ebaec: A tool can put its own values beside a statement's state, as in `**R1** (decided, beta, must)`. A file declares what each slot holds with `metadata.ail.qualifiers`, such as `sdd.grade, sdd.class`. The library gives each value by name, and `instruction state` prints them. A statement's seal covers each qualifier under its slot's name, so changing a value or swapping the names breaks it, while reordering names and values together does not. A statement without qualifiers keeps its seal. Changing a qualifier makes no passing eval case stale. A section's state takes none.
  
  `instruction check` now fails words in the parentheses of a state, such as `**R1** (decided, see below)`, when the file declares no slot for them. Before, they were read as ordinary text.

## 3.8.1

### Patch Changes

- 94fbe50: The plugin no longer ships the hook that refused an agent's first direct edit of a file that opts in to the instruction language. The `ail` skill's description and the `AGENTS.md` line that `init-cyber-agentkit` offers are what make an agent load it. This also ends the Node process on each prompt and edit, and the question Codex may ask about trusting the hook.

## 3.8.0

### Minor Changes

- 54ee3ae: On Claude Code and GitHub Copilot CLI, the plugin now refuses an agent's first direct edit of a file that opts in to the instruction language, once per session and per subagent, until the agent has loaded the `ail` skill.
- 9293010: The `instruction` skill is renamed to `ail`. `ail` also loads before an agent edits agent instructions, such as an
  `AGENTS.md`, a skill, or a guide, and another skill or plugin can call it by name with an operation, a file, and an
  address. `instruction` still works by name and hands the request to `ail`; it is removed in the next major release.
  The `cyber-agentkit instruction` commands keep their names.
- 983aae8: A statement's `seal` can name the tool keys it covers, such as `seal: 4a857fc7 sdd.grade`. `instruction seal` takes them with `--cover`, and `instruction check` reports a changed, removed, or dropped key as a broken seal. A seal that names no key keeps its value. The library takes `cover` as a tool id and a key apart, and answers `sealedKeys` on the statement. An older version reports a seal that names keys as broken.
- 75404f5: Eval staleness now leaves every tool's key, such as `sdd.grade`, out of the hash of a skill's inputs, so changing one keeps a passing case current. It no longer leaves a state, `from`, `seal`, or `plugin` out of a code block or inline code, so a skill that teaches the syntax goes stale when its example changes.
  
  A skill that holds a tool's key, or shows one of these in code, has its recorded entries go stale once. Run the cases, or carry the entries that were current before upgrading with `skill carry`.

### Patch Changes

- 174353a: An empty `<!-- ail -->` comment is now used. `instruction seal`, `instruction annotate`, and the library's setters write their key into it instead of adding a second comment. `instruction check` warns `multiple-comments` when a block has an empty comment beside another, and `instruction format` merges the two. A comment that is alone on its block stays as written.

## 3.7.0

### Minor Changes

- 750dd95: A block now has one `ail` comment for the language's keys and every tool's keys, such as `<!-- ail seal: 0123abcd; sdd.why: cost -->`. A second comment, a tool's included, is warned of as `multiple-comments`, and `instruction format` merges it. It refuses a tool's key written in both comments. The opt-in comment still takes only the language's keys.
  
  New functions part a tool's id from its key, so a tool never writes or parses the dot: `annotateInstructionToolKey`, `groupKeysByTool`, `readAnnotationCommentByTool`, and `writeAnnotationCommentByTool`.

## 3.6.0

### Minor Changes

- 576b26e: `cyber-agentkit/instruction-language` exports `completeInstructionText`, which answers what to suggest at an offset in one file that opts in to AIL: ids after `[#` and after `#` in `depends`, keys in an `ail` comment and in front matter, states after a bold ID, and, when given a way to list a folder, files and folders where a path goes. An editor's language server can build completion on it.

### Patch Changes

- 79d4a84: The bundled AIL documentation now starts from how you use AIL: the editor extension and asking your agent. The commands are under "Commands and CI", for agents, skill authors, and CI.
- eec380e: `instruction rename`, `move`, `split`, and `merge` now rewrite a plain `[#R2]` (or `depends: #R2`) in an override named with `--also`, when the override has no `R2` of its own, so it means the plugin's rule. `instruction trace` lists it, and `instruction delete` is refused while it stands.
- 9456378: `reference load` and `reference check` now warn `unknown-version` when a guide declares an instruction language version they do not know, such as `1.0` or `2.0`. The warning names the file, the version, and what to write. The guide is still loaded, and `check` does not fail on it.

## 3.5.0

### Minor Changes

- d848761: AIL files now declare version `0.1`: `ail: "0.1"` in front matter, or `<!-- ail 0.1 -->` before the first heading. The
  language is experimental, and its syntax may change in a minor release. While it is `0.x`, a change that breaks existing
  files raises the minor number.
  
  A file that says `1.0` is now an `unknown-version` error. Change `1.0` to `0.1` in your files when you upgrade.
  `instruction init` and the `enhance` skill opt a file in with `0.1`.
- cfc0a65: Change one rule of a guide a plugin ships, and keep the author's later changes to the others. When the guide and your file
  both opt in to the agent instruction language and the guide labels its rules, such as `**R3**`, write only that rule under
  the same heading. A new label adds a rule, and `<!-- ail remove: #R2 -->` under the heading drops one.
  
  - `<!-- ail over: 451ae26a -->` records which text you replaced. `reference load` and `reference check` warn when the author
    changes it. `reference check` gives the value to add, and `reference customize` writes it for you.
  - `ail.extends` lists the files yours is laid over, in order. An item can take one section, or say how it applies, such as
    `[combine, house]`. The older `extends` line keeps working.
  - `reference load --trace` shows which file each labelled rule came from, and which were removed.
  - `instruction rename`, `move`, `split`, and `merge` update the files laid over the one you change when you name them with
    `--also`, and fail with `broken-override` when one cannot follow. `trace` lists what they say of a rule, and `delete` is
    refused while one still uses it.
  - `instruction check` fails on an `extends` that names a file twice or holds an item it cannot read.
  
  A file that has not opted in still merges by section. When both files had already opted in and label their rules, a section
  that left some of the author's rules out now gets them back: add `<!-- merge: replace -->` under its heading to keep
  replacing the whole section.

### Patch Changes

- f1224ec: The documentation presents the reference system as **Customization**: you extend a skill's guides and override only the
  sections you want to change. A Markdown reference is called a guide. The `reference` command, its folders, and the
  library's API keep their names, and the `reference` skill also answers requests that say "guide".
- 1fd9d37: The package and plugin descriptions, keywords, and readme now lead with AIL, the agent instruction language, and with
  checking, testing, and customizing agent instructions. The harness toolkit follows. The name and the API are unchanged.

## 3.4.0

### Minor Changes

- 06a3532: `cyber-agentkit/instruction-language` exports what a tool needs to read and write one annotation comment:
  `readAnnotationComment` answers the version, each key and value, and where each is written, and
  `writeAnnotationComment` writes a comment only when it reads back the same. It also exports `settledStates`,
  `sourcedStates`, and `normalizeInstructionText`, which gives the text that every position counts from.
- ec23426: A rename keeps a valid seal valid. When `instruction rename` rewrites words that a section's or a statement's seal
  covers, it writes the seal again and names it, in the answer (`resealed`) and in the output. A seal that was already
  broken stays broken. `move`, `split`, and `merge` do the same for the mentions they rewrite, and `move` also for the
  heading levels it changes. Words that a command adds to or takes out of a sealed section still break its seal.

## 3.3.0

### Minor Changes

- 6925fdf: `instruction seal` now seals a statement (a list item or paragraph with a bold ID) in any state, and `sealInstructionStatement` does the same in the library. A statement's seal uses the same `seal` key and covers its state and words, so `instruction check` reports `broken-seal` when either changes. On an approved, decided, or accepted statement it says the owner confirmed the text; on any other it records the text as last written and confirms nothing. Section seals are unchanged.
  
  A `seal` written by hand on a statement was read as `unplaced-key` before. It is now checked.

### Patch Changes

- 8371780: `instruction format` no longer refuses a file whose comment writes `from` before `seal`, which is the order `instruction seal --from` writes. It reorders the comment.

## 3.2.0

### Minor Changes

- 94fb0aa: `instruction compare` now runs each case 5 times per wording by default, with a criterion passing on a majority of the runs, and checks an estimate against a budget before the first run. Over the budget it starts nothing and says how to go on. The budget is $10 or 100 agent runs, with judge calls counted toward the cost, and a `## compare budget` heading of the `skill-design.autonomy` reference, or a `## test budget` you set, changes it. `--budget-cost` and `--budget-runs` change it for one comparison.
- 1c74ea2: Add `cyber-agentkit instruction install`, which installs one instruction text, a Markdown file or one of its sections, either as a section of an instruction file (the default) or as a SessionStart hook on Claude Code, Codex, and GitHub Copilot CLI. Without `--as` it shows both and writes nothing. The hook adds nothing when a file the harness loads already carries the text, so installing both ways loads it once. This replaces `cyberplace hook register` for instruction hooks.
- c431d92: The instruction model says where its parts are written. Each key has `range`, `valueRange`, and `itemRanges`; a section's
  `from`, `seal`, and `plugin` and an entry's `from` have them too (`fromRanges`, `sealRanges`, `pluginRanges`); and each
  `depends` edge has the `range` of its target. An edge and a mention now carry `kind`, `edge` or `mention`. A tool's own
  front matter keys, `metadata.<tool>.<key>`, are in `keys`.
  
  `range` is no longer what tells a mention from an edge: read `kind`. TypeScript code that builds an `InstructionEdge`
  itself must now give it a `kind`.
- 7184829: Asking `skill test` or `instruction compare` for more runs of an unchanged case now keeps the saved runs and makes only the missing ones, so going from 3 runs to 5 costs 2 new runs per case, with each arm or wording, and the verdict counts all 5. When the skill or wording, case, checks, harness, model, or judge changed, every run is new. `--estimate` and `--plan` count and price only the new runs, and the report says how many were reused, from which result. Under `skill test --runs`, a skill that keeps the default pass mark now passes on more than half of the runs, such as 3 of 5 rather than 4 of 5; a stricter mark of its own keeps its share.
- cfb260a: A plugin you add now works without a question first: a reference it shares with the plugin that owns the name applies above the owner's version, and `load` says so in one `plugin-changed` line with the command that keeps either one. Two plugins that build on the same version are still `ambiguous`. An owner can lock a reference with `locked: true`, and the `skill test` sandbox references and the `skill vet` trusted sources list ship locked. Two plugins of one name that differ are reported. A plugin's own copy over its own skill's default no longer warns.

### Patch Changes

- 5d7ea87: A skill whose evals set no `threshold` now passes a case only on more than half of its runs, such as 3 of 5. The mark was
  2 runs whatever the run count. A skill that sets `runs` above 3 and no `threshold` may now fail cases that passed before.
  A saved result does not turn stale for this, so run `skill test --all` to judge such a skill again. A single run with no
  `threshold` now passes on that run, and `skill check` no longer fails it.
- 739cff3: When a failed round stops `skill test`, the report now says why, how many cases did not run, and which option runs them. The help of `--all`, `--batches`, and `--keep-going` says how they differ.
- 5ad478d: Fix `skill test` leaving a `skill-test-models-*` folder in the system temp directory each time it asks Claude Code which model each name stands for.
- b653c9b: Correct the commands, flags, defaults, and harness list that the package readme and the bundled documentation pages named wrongly.

## 3.1.0

### Minor Changes

- 6e4aa6d: The library now exports `instructionAssets`, the asset lookup `instruction check` uses, so a tool that checks a file itself reports the same `asset:` errors. It takes the folder to read assets from, the working folder by default.
- 998b913: `instruction trace`, `rename`, `delete`, `move`, `split`, and `merge` now follow ids cited in the `from` key, and in each key named with the new, repeatable `--cites <key>` option, such as `--cites sdd.from`. Before, a rename left `from: #R4` stale. `delete` is now refused while a `from` item still names the id. `trace` also lists the uses whose address goes through the id, marked `through`.
- d29a483: `instruction delete --with-text` removes a whole entry, or a section with everything under it, along with the comments that belong to it. Before, deleting an entry's id left the line without it. The command prints the text and writes nothing until `--yes` is given. It is refused while anything outside the removed text still names an id in it, and lists every such use. The library adds `deleteInstructionText` and `deleteInstructionTextAcross`. `delete` without the option behaves as before.
  
  It also refuses when the text that stays would not read as before, such as a numbered item that would become part of a paragraph, and it keeps a comment that sits right above the next heading.
- d395c4a: The instruction model now says where a state sits: a section and an entry with a `state` carry `stateRange`, the range of the state word, so a tool can color or point at it without finding the word again. `instruction tree` prints the model, so its output shows the new field.
- e0a5a84: `skill structure` now opens with a two-line summary to quote: each scope's isolation, and the blast radius and cohesion of the widest shared part. When the only shared parts are ones every routed skill has, it says they are no reason to restructure. Before, a reader had to work these out from about a hundred lines. JSON output gains `summary`, and `skill create` and `skill update` report those lines.

### Patch Changes

- 0ad168f: After `skill test --batches all`, `skill accept` now records the same hashes as saving each batch did, so a case that was current stays current.
- 86e020b: `skill test --batches all` now runs every selected case, in more batches, instead of sampling a lighter category down to the run limit. The report names the cases a test leaves out and the passing cases it leaves unsaved, each with why, and says what made it exit 1.
- d4b4ecd: The bundled Agent Configuration docs describe how the packages work today. Router skills have their own page, the gateway skill page describes a skill that invokes an agent, and the direct invocation skill page is now the name-only skill page.
- 4541460: `instruction merge` no longer repeats a dependency. Merging `configure` into `setup` turned `depends: #setup, #configure` into `depends: #setup, #setup`; it now writes `depends: #setup`, also in the files named with `--also` and in front matter. `instruction move` and `instruction split` do the same when their change makes a list name one target twice. Mentions in the text stay.
- 9d5be08: `skill test` no longer runs a baseline again for a change to a plugin file its recorded run never opened, such as a built file, a shared reference, a design spec, or a glossary, or to a build-only field of `plugin.json`. A fresh clone with the plugin not built reuses it too. Hooks, agents, commands, servers, `bin/`, and what the manifest's component fields name always count, and every file counts when what a run opened cannot be told. `baseline rerun:` now names the file that changed. A baseline recorded by an earlier version is reused only while the plugin as a whole is unchanged.
- df54420: A range of ids written with a bare number as its end, such as `#{UC1..3}`, still fails the check, and the error now says a range needs the full id on both ends and gives the corrected text, `#{UC1..UC3}`.
- f14000d: `instruction rename`, `delete`, `move`, `split`, `merge`, and `trace` now treat a symlink and the file it points to as one file. Naming both no longer writes the file twice, which could undo the change to the id and keep the changed references. A reference that reaches the file through a symlink is now found and updated, with its path as written. In the library, the functions behind these commands take an optional last argument, `realPath`, that tells which paths name one file.
- 040da5b: `/dogfood`, `/reference`, `/instruction`, and `/asset` now show their help when called with no arguments, and each takes
  a `help` command. A request in words still goes to the command that fits it. A bare `/dogfood` no longer runs `status`,
  and a bare `/reference` no longer lists the references; ask it to list them.
  The docs now say that showing help on a bare call is optional for a router skill: its author chooses what that call does.
- d626c69: The docs of the agent instruction language now say that a table row cites an id, as `[#R1]`, and never declares one. Declare the id on a list item, a paragraph, or a heading; the table can come before or after it. How files are read is unchanged.
- 79b7b32: `skill test` installs a script sandbox with a zod free of [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5), and moves it to `@anthropic-ai/sandbox-runtime` 0.0.84. It now installs the sandbox with `npm install`, apart from the `npx` install of promptfoo.
- a067a26: `skill check` and `skill fix` now treat a description that names a file the skill reads or writes, or a step it takes, as
  saying how the skill works (TRG-3), unless a user would type that file name.

## 3.0.0

### Major Changes

- a5cd60e: The agent instruction language records how settled each statement is, and every section has a visible id.
  
  **New**
  
  - State marks (`approved`, `decided`, `accepted`, `tentative`, `derived`, `borrowed`, `assumed`) on a section or a statement with a bold ID, with `from` and `seal` records. `instruction check` enforces them.
  - `instruction state`, which reads a state and its `from`, and `instruction seal`, which writes a `seal` with `--yes`.
  - The `init-cyber-agentkit` skill adds the line that explains the marks to your `AGENTS.md`.
  - A change of state alone leaves a passing eval result current.
  
  **Breaking: the annotation key `id` is no longer read.**
  
  - Run `instruction format` on each opted-in file. It drops ids that match the heading, turns `id: plugin:name` into `plugin: plugin:name`, and rewrites references in the same file.
  - References from other files to a dropped id are not rewritten. `instruction format` warns with the old and new address, and `instruction check` fails on each reference that no longer resolves.
  - A section is named by its heading anchor or a bold ID in the heading, so an id path now includes every heading above it.
  - An anchor alone does not narrow an eval case. To narrow one, give the section a bold ID, or name it in a `depends`, from the same file or another.
  - Eval results recorded for skills that used `id` go out of date once.

### Minor Changes

- 560bd5e: A trigger case can now list `beside`: saved copies of another skill's `name` and `description`, such as `beside: [files/universal-plugin.md]`. Each run of the case offers the agent that skill, which does no work, beside the skill under test, so a request that belongs to it has somewhere to go. The result says which one took the request, or that none did.
  
  A change to a saved copy makes only its case stale. Cases without `beside` keep their recorded results. The `plugin-eval` backend reports a case with `beside` as not run.
- c89ca76: References have a new tier, `local`, for changes one person makes in one repository. Its files are in `cyber-agentkit/references/` inside the git folder that every worktree of the clone shares, so each worktree reads the same ones, git never commits them, and deleting the clone deletes them. It applies over the `repo` tier, and a managed reference still applies over it.
  
  `reference create`, `customize`, and `delete`, and `harness add` and `harness remove`, take `--scope local`, and `reference where` lists the file. Outside a git repository there is no such tier: loading passes over it, and writing to it is refused.
  
  `skill test` never reads its sandbox settings from the `local` tier, since git shows no change there, and warns when it finds some.
- 8ac2c08: An opted-in instruction file can now depend on an asset by its full file name, as `asset:issue-template.md`, written out or through a short key. The `unsupported-asset` warning is gone.
  
  `instruction check` and `skill check` now fail on an asset that is missing or that two plugins hold, whether a short key stands for it or a dependency names it, and on a `#` part on an asset, in a dependency or in square brackets. `instruction format` and `instruction explain` look for assets as the check does, and `skill test` marks a case stale when the asset it depends on changes.

### Patch Changes

- d91d306: `skill check` no longer warns (SHP-25) that a skill repeats a sibling skill when the repeated text is a default copy that `reference defaults` wrote from a reference in the skill's plugin. A copy you edited, a `.default.md` file the plugin has no reference for, and text you write in a skill yourself still warn.
- 2d0a15f: The line `init-cyber-agentkit` adds now also tells agents to change an approved, decided, or accepted rule only after the owner okays it, to tell the owner about a conflict between rules, and what a rule with no mark means.
  
  A repository that already holds the earlier line keeps it. Run `init-cyber-agentkit` again to see both lines and choose.
- b8a494c: `reference migrate --write` no longer stops with a file system error when it renames a reference kept as a folder and the new name is already a folder that holds files, or a file. The plan shows that rename as one to do by hand, says why, and `--write` migrates the rest.
- 631e974: `skill test` no longer reuses a baseline, a recorded run without the skill, after a change to another skill that the run read by opening its files. Before, another skill of the plugin counted only when the run called it, so the skill could be compared with a result that no longer held. When it cannot be told which skills a run opened, such as when it searched the whole plugin or its tool calls were not recorded, every other skill counts.
  
  A baseline recorded before this version does not say which files its runs opened, so in a plugin with more than one skill it runs again once, and `baseline rerun:` says why.
- 17e5070: `skill test` now counts a call to a stubbed skill however the model makes it. A call made by running the stub's reply script from a shell, with no skill call, was left out, so `skill-called` reported "found 0" for a call the stub had answered. A call made with the skill tool is still counted once. This covers stubs that run a reply script: those with `replies`, `patch`, or `files`.
  
  For a case with such a stub, baseline runs recorded before this release are not reused, so its next test runs the baseline again. Every other case keeps its recorded baseline.
- dc2dc22: `skill check` now warns (SHP-11) about a Markdown file at a skill's root only when following links from `SKILL.md`, through each file they lead to, reaches it. A change or verdict record that nothing links no longer warns.
  
  A skill's own spec, `<skill-name>.spec.md`, now warns when it is linked: it is about the skill's design, not its run time, so an agent that loads it spends tokens on nothing it needs. Remove the link.
- b41702e: `skill check` no longer stops with `URI malformed` when a link holds a stray percent sign, as in `[x](100%.md)` or `[x](a.md#100%)`. The link is read as it is written, so it is reported like any other broken link, with the file that holds it.

## 2.32.0

### Minor Changes

- 3fe312f: `asset load`, `names`, `where`, `select`, `create --copy`, and `loadAsset` take an asset's full file name, such as `permissions.json` or `run.bat`, and answer with the file of exactly that name. A name without the extension finds the same files as before, unless a file is named exactly that. A binary file now answers with its `path` and no `content`, with the format `binary`. `asset create` and `asset update` refuse a `--from` file they cannot read with the code `from-unreadable`. `asset names` takes `--default <skill folder>`, so it lists the skill's own files too. `asset create` and `asset update` write the bytes of a `--from` file unchanged, so a binary file is no longer corrupted.

### Patch Changes

- 5c738e2: Assets now say what really happened. When you give a name without its extension, an empty file is no longer offered: `asset select` refuses a plugin or `default` whose file is empty, an ambiguous name leaves it out of its options and says why when none is left, and `asset names` lists such a file under its full name. Loading such a name warns `selection-empty` if an earlier selection points at an empty file. Loading a text file that is not valid UTF-8 warns `not-utf8`, because some of its characters were replaced. After `asset select`, the message names the one file that answers, the command shows that answer's warnings, and with `--format json` it returns a structured result. The `default-in-tier` warning now says that a skill's default asset belongs in the skill's own `assets/` folder.
- ad6fa1d: Asset commands no longer write outside their folder through a symlink. `asset create`, `update`, and `delete` stay inside the skill's `assets/` folder, and `asset select` and `create --copy` stay inside the repository when they write to the project, refusing anything else with the code `path-invalid`. `create --copy` never writes through a link to a file that does not exist; it answers `exists`. A symlink also cannot lead these writes into a `.git` or `node_modules` folder. Links you make in your own `~/.agents/assets` are still followed.
- 8558ce0: Reference commands no longer write outside the repository through a symlink. `reference create`, `customize`, `delete`, and `defaults` refuse with the code `link-refused` when a link would take the change out of the repository or into a `.git` or `node_modules` folder, or when the link loops or names nothing, and `--dry-run` answers the same. `reference migrate` shows such a file as a `manual` row and changes the rest. Links that stay inside the repository still work, and links you make in your own `~/.agents/references` are still followed. It also no longer lets one data file overwrite another when two older names are renamed to the same new name.

## 2.31.0

### Minor Changes

- 4c3ee81: `instruction check` warns when a file has `ail` comments but does not opt in, as when its opt-in comment is misspelled, and
  fails on it with `--strict`. Before, such a file was not checked and nothing said so.
- 3ad5bde: `instruction check` takes several files and folders, as `instruction format` does, so one command in CI can check many files. A run over several paths or a folder gives a list with one status per file; a run that names one file gives the same report as before.
- fb7d881: `instruction format --check` names the first line of each file that is not in canonical form.
- a30eaab: Let an instruction file give a file, a URL, or a reference a short key, and use the key wherever a dependency or a mention names it. Declare it with `ail.imports.<key>` in front matter, or `imports.<key>` in the comment that opts the file in, and write `depends: ctl#setup` or `[ctl#R4]`. `ail.implements.<key>` also says the file fulfils what the target asks for. `instruction` commands, `skill check`, and `skill test` follow the keys, and adding one re-runs no eval case.
  
  A key for a URL takes the name of a part of the page, as in `spec#Key_Terms`, also when the URL has a `#` part of its own. In a dependency any other text after the `#`, such as an issue number, fails the check. In square brackets it stays ordinary text, so `[tools#123]` can still name an issue.
  
  Front matter that writes one declaration twice cannot be read. The library functions that find, trace, or change an id answer `repeated-declaration` for such a file, with its path and line, and refuse a trace or a change when another file you name is one. `judgeSections` and `planEnhance` give it that status too, and `applyEnhancement` and `adoptSections` refuse it with that code.
  
  `instruction check` now warns of another tool's key in the comment that opts a file in, and `instruction format` keeps that tool's own comment apart from it.
- 7128c47: `reference create --in` and `reference customize --in` refuse a folder that is in a repository of its own, or a link out of
  the project, with the code `in-folder-unread`. Before, they wrote a file there that loading never reads.
- fec1dcd: `reference where` lists only files that loading the reference reads. For a JSON, YAML, TOML, or text reference it gives a file of the same kind, not a Markdown one. A place where no file would be read, such as a folder git ignores, is under `omitted` with the reason. Asked for an older name, it gives the file under the new name. `reference customize --in` now also refuses a folder an ignore file names when its file is tracked, since loading does not read it.
- 917c39c: `skill test` runs a skill's evals in rounds of up to four related cases and stops at the first round with a failure, so a
  broken skill no longer pays for the rest of its suite. The cases that failed last time run first. The report says how many
  rounds ran and which cases it did not reach, and the cases that passed are still saved. Pass `--keep-going` to run every
  round anyway.
  
  A failure in any category now makes the command exit 1. Before, a failing trigger, unit, or edge case was listed and the
  command still exited 0. Mark a failure you accept with `skill fails`.

### Patch Changes

- 7161b23: Add documentation pages that explain AIL, the agent instruction language. They are on the website, and `reference docs` finds them offline.
- fd1a3d6: The `instruction` skill's `check` takes several files and folders, and explains the report over them.
- 066a053: A reference file that starts with a byte order mark, as some Windows editors save it, is now read like any other. Before,
  its front matter or first heading was ignored with no warning, and `reference customize` added a second front matter block.
- 699123a: `reference list`, `reference search`, and `reference check` are several times faster when many plugins are installed: each
  plugin's references are read once for names and aliases, not once for every row.
- 2aa7234: A reference with Windows line endings now composes like any other. Before, customizing one section of it could drop the
  rest of the document, or give the section twice, with no warning.
- b020239: `/skill fix` decides the checks that need reading before its first repair, also when a check already ran in the session. Asked
  to "check this skill, then fix what you find", it used to repair only what the script reported.

## 2.30.0

### Minor Changes

- eb296da: Treat only the string `"1.0"` in `metadata.ail` as an AIL opt-in. Any other value (`"2.0"`, an unquoted YAML number, empty, `null`) is an `unknown-version` error, so callers can refuse the file instead of reading it as 1.0. Write `ail: "1.0"` (quoted).
- 1102228: The agent instruction language no longer defines criteria. A criterion marker such as `- **C1.**` belongs to spec-driven development, not to the language, so the language reads it as ordinary text. `skill check`'s INL-2 no longer reports a criterion id used twice in a file that opts in; CRI-2 still fails a duplicate `C<n>` under `## Done when`, across `SKILL.md` and the files it links. The language is experimental and keeps no backward compatibility: a file that relied on INL-2 to catch a repeated criterion id in a `references/` file that `SKILL.md` does not link no longer gets that failure. The model and its JSON Schema are unchanged; they never listed criteria. Annotations, sections, entries, keys, and edges are unchanged ([#731](https://github.com/cyber-uni/cyber-agentkit/issues/731)).
- 343fa99: Measure `skill structure` of an opted-in skill from its declared edges, and name that source in the report.
- f825838: Let `reference excerpt` find an opted-in contract's party section by its declared id, so a reworded heading still yields the same section.
- 536f2e5: `instruction explain` now explains a file that overrides a named reference whenever the composed reference opts in, even when the file itself leaves the opt-in out. It names the layers the reference is composed from and the one the opt-in came from.
- dbe7940: `instruction explain` on a file of a skill now lists the skill's criteria under the section that holds each one. With `--case`, it also names the criteria the case grades and where each one sits.
- d75e8a1: `instruction explain` on a plugin's shared reference now lists, for each section, the eval scopes and cases of every skill in that plugin that read it, so you can see which cases an edit would make stale.
- 6a9742c: `instruction explain` on an `AGENTS.md`, or any opted-in file outside a skill, now names the stored `instruction compare` results that a change to each section would make stale. It also names the ones that are already out of date.
- 7031265: Keep a composed heading's blank line after its comments when the source had one, and write none when it had none.
- 1e4f720: Keep a heading's blank line after its comments when the source had one, and write none when it had none.
- 628d577: A heading of any level in an opted-in instruction file declares its entry id through its bold leading label: `### **UC18** (induced) — title` declares `UC18`. A bare (`### UC18 — title`) or backticked label declares nothing, and neither does a bold label followed by a comma or semicolon, nor bold text that is not a label such as `### **Note**`. A label declared twice under one parent is a duplicate.
- 49f8436: Read a heading's comments across blank lines, so an annotation after another tool's comment and a blank line still describes the heading.
- 3ee949b: `instruction annotate`, and `annotateInstructionId`, set or remove one key of a declared section's or entry's annotation, such as `sdd.state`, and leave the rest of the file as written.
- f4dcb05: `traceInstructionId` and the functions that rename, delete, move, split, and merge a declaration answer `{ status: 'not-opted-in' }` for a file that did not opt in, as `findInstructionSection` does.
  
  `instruction split` names each edge and mention that still needs a part, takes one by its line, as `--edge line:12=<part>`, and falls back to the section a list item sits in.
  
  The syntax tree and `targetMembers` read a group such as `a.md#{R1, R3..R5}` as one target for each id.
- 364e828: `instruction check --strict`, and the `strict` option of `checkInstructionFile`, make a warning fail the check, so CI catches a typo such as `depnds:`.
- bd98f18: `<!-- ail 2.0 -->`, or any opt-in comment with a version other than `1.0`, is now an `unknown-version` error, as it already is in front matter. The file was read as 1.0 without a word before, so `instruction check` passed and `instruction format` could rewrite it by the wrong rules.
- 5f36e5a: Add `deleteInstructionIdAcross` and `instruction delete --also`. They refuse the delete when a `depends` edge of a named other file still names the declaration.
- 19d682c: Add `instruction delete`. It removes a declared id in an opted-in file so that address no longer names a section or an entry, leaving every other character as written.
- 6f49eb0: Add `deleteInstructionId` on `cyber-agentkit/instruction-language`. It removes a declared id in an opted-in file so that address no longer names a section or an entry, leaving every other character as written.
- 0a7d50b: An edge to one entry, such as `depends: spec.md#route/R3`, now reads that entry alone. `skill test` keeps an eval case current when another part of the section changes, and `instruction explain` names the entry as what is read.
- ecaf07c: Add `isIdentifier` and `identifierGrammar` on `cyber-agentkit/instruction-language`. They recognize the SDD label form so a tool can tell an Identifier from other text without copying the pattern.
- 9f02c32: Add `instruction init`, which proposes the opt-in, section ids, and `depends` edges for an instruction file, and writes them only with `--yes`.
- 2a30e70: Add the `cyber-agentkit/instruction-language` subpath. It exports `parseInstructionFile`, the instruction model types, and the check and edge helpers they use, so a bundler that only needs the parser can leave out the rest of the package.
- 01f6c14: An opted-in file can mention a declared id without depending on it: a `depends` target with an address in square brackets, such as `[#R4]` or `[spec.md#{R1, R3..R5}]`, in a paragraph, a list item, or a table row.
  
  `instruction check` fails on a mention that names nothing and warns about one that Markdown reads as a link, `instruction trace` lists mentions, `instruction delete` refuses while one is left, and `rename`, `move`, `split`, and `merge` rewrite them. A mention never makes an eval result stale. The model holds them in `mentions`.
- 69100df: Add `mergeInstructionSectionAcross` and `instruction merge --also`. They rewrite every `depends` edge of a named other file that named the dropped section, or a declaration under it.
- d838c92: Add `instruction merge`. It merges two declared sections of the same parent, keeps the first id, and rewrites every same-file `depends` edge that named either section.
- addebd1: Add `mergeInstructionSection` on `cyber-agentkit/instruction-language`. It merges two declared sections of the same parent, keeps the first id, and rewrites every same-file `depends` edge that named either section.
- 5b506cc: Add `moveInstructionSectionAcross` and `instruction move --also`. They rewrite every `depends` edge of a named other file that named a moved declaration.
- 0564a2a: Add `instruction move`. It moves a declared section and the subsections under it under another parent of the same opted-in file, and rewrites every same-file `depends` edge that named a moved declaration.
- f91523a: Add `moveInstructionSection` on `cyber-agentkit/instruction-language`. It moves a declared section and the subsections under it under another parent of the same opted-in file, and rewrites every same-file `depends` edge that named a moved declaration.
- 9cc1790: The instruction language model is read from the same CommonMark parse as the syntax tree, so the two always agree. A heading or label inside a deeply nested code block, an HTML block, or an open comment no longer declares an id, and a list item ends where a quote after it begins.
- f1a618c: Add `parseAddress` and `parseTarget`. An address reads as its namespace, name segments, and final entry id, and a `depends` item reads as a URL, a `ref:` reference, or a path with an optional address.
- a5bd4dc: Read an entry id into the parts between its dots with `parseEntryId`, and keep that split on a parsed address.
- 328993e: Read an Identifier into its letters, its first number, and each dotted number with `parseIdentifier`, and keep that split on a bold label in the syntax tree.
- 45ba7fd: Read an annotation key into its one or two grammar names, and keep each name's source range on the syntax tree.
- 03386e3: Read a namespace into the parts between its dots with `parseNamespace`, and keep that split on a parsed address.
- 44a28b5: Read an annotation version into its dotted numbers, and keep those parts on the syntax tree beside the version token.
- 90b6388: Add `renameInstructionIdAcross` and `instruction rename --also`. They rename a declared id and rewrite every `depends` edge, in that file and in each named other file, that named it.
- 2718389: Add `instruction rename`. It renames a declared id in an opted-in file and rewrites every same-file `depends` edge that named it, leaving every other character as written.
- 63744cf: Add `renameInstructionId` on `cyber-agentkit/instruction-language`. It renames a declared id in an opted-in file and rewrites every same-file `depends` edge that named it, leaving every other character as written.
- 407478f: Teach the `instruction` skill to opt a file in, read its syntax tree, trace a declared id, and rename, delete, move, split, or merge a section.
- 894d62a: Add `splitInstructionSectionAcross` and `instruction split --also`. They rewrite every `depends` edge of a named other file that named the original section, to the part the author chose.
- 1dd43e3: Add `instruction split`. It splits a declared section at a heading inside it and rewrites every same-file `depends` edge that named the original section to the part `--edge` chooses.
- 3398acf: Add `splitInstructionSection` on `cyber-agentkit/instruction-language`. It splits a declared section at a heading inside it and rewrites every same-file `depends` edge that named the original section to the part the caller chose.
- 090c29a: Add `parseInstructionTree` on `cyber-agentkit/instruction-language`. An opted-in file is read into a syntax tree of its Markdown nodes with source positions, plus the AIL annotations, Identifiers, sections, entries, and edges that overlay them.
- 223cb6f: A `depends` target can name several ids of one file as a group, `spec.md#{R1, R4}`, with ranges of Identifiers, `spec.md#{R1..R4, UC2}`. Each id is an edge of its own that resolves by itself and carries the `group` it is written in. Rename, move, split, and merge rewrite an address inside a group, and stop at an id that only a range takes in.
  
  A comma inside braces no longer separates items, for any annotation key.
- 905ce2a: Add `traceInstructionIdAcross` and `instruction trace --also`. They list every `depends` edge, in the traced file and in each named other file, that names a declared id.
- 86ceee7: Add `traceInstructionId` on `cyber-agentkit/instruction-language`. It finds the section or entry an address names in an opted-in file and lists every same-file `depends` edge that names that declaration.
- 5fef940: Add `instruction tree` and `instruction trace`. `tree` reads an opted-in file as a syntax tree. `trace` finds a declared id and lists the same-file `depends` edges that name it.
- edf4c34: A list item of an opted-in instruction file declares its entry id through its bold leading label: `- **E65** (induced) text` declares `E65`. The `id` key in the item's annotation no longer gives it an id. Bare (`- E65 text`) and backticked labels declare nothing, and neither does a bold label followed by a comma or semicolon, nor bold text that is not a label such as `**Note**`. Paragraphs still take their id from the annotation.
- e206ddf: A `;` inside an annotation value no longer drops the whole annotation. The reader keeps the keys it can read and reports the part it cannot read as a `malformed-annotation` warning with its line, which `instruction check` does not fail on. `format` refuses such a file rather than rewrite it without that part. An item still cannot hold `;`, and quoting stays reserved ([#737](https://github.com/cyber-uni/cyber-agentkit/issues/737)).
- a625596: Warn from `skill check` when an opted-in skill file is not in canonical form, without failing the check.
- a9dd784: When an edit makes an eval case stale, `skill test` prints the `instruction explain` command that shows what the case reads.
- 233eaf6: Warn from `skill check` when an opted-in skill links to a file or a section its `depends` does not list.

### Patch Changes

- 33cd770: Keep a section's id when a layer patches a reference whose id comment spans more than one line, or has text after its `-->`. Composition now reads the comments under a heading as the instruction parser does, so `## Tone` with `<!-- ail id:` and `tone -->` on two lines keeps id `tone` once a project layer patches it, and an id comment with text after it is kept as written, as `instruction format` keeps it ([#732](https://github.com/cyber-uni/cyber-agentkit/issues/732)).
  
  A composed section's annotation comment stands one blank line under its heading. Between the comment and the text that follows, composition keeps what the layer that wrote the comment had there: `## A`, `<!-- ail id: a -->`, `Body.` on consecutive lines composes with no blank line before `Body.`, also when a layer above changes only the text. When the layer that wrote the comment has no text, the spacing comes from the layer whose text follows. The same holds for a heading with only another tool's comments.
  
  A composed file that opts in to the instruction language now always passes `instruction format --check`. The notice that the later text wins stands before the file's `ail` comment, and another tool's comment from one layer stands right after the annotation of another.
- 7963e26: Treat a file whose `metadata.ail` is not `"1.0"` as not opted in when `instruction enhance` recognises plugin sections, so a null or unknown version stays blocked instead of being read as opted in.
- 0e905a1: Keep an Identifier's letters, number, and dotted numbers on a parsed address whose final id is one.
- 4b844e7: Record the source range of each annotation item on an instruction file's syntax tree, and rewrite a `depends` target from that range.
- eb42cef: Record the source range of each annotation key token, and of each part the reader could not read, on the syntax tree.
- ac4fd13: Keep an annotation comment's `<!--`, `-->`, and each `;`, `:`, and `,` on the syntax tree, with the source range of each mark.
- 2f68f89: Keep the `ail` tag of an annotation on the syntax tree, with the source range of that word.
- ef21a8e: Keep an annotation comment's version, and the source range of that token, on the syntax tree.
- 17d003e: Read a heading's bold label with a dot, such as `### **UC3.2** title`, as the section's id. `instruction check` refused it as an invalid id. An address may also pass through such an id: `#UC3.2/R1`.
- aec8174: Keep the grammar target of each `depends` item on the edge, so a file, section, and entry edge all carry the same parse.
- f3bdfc4: Record a `depends` edge of the whole file on the syntax tree's root, including one declared in front matter.
- a53e58a: Rename, move, split, and merge now rewrite a `depends` edge written in front matter, `metadata.ail.depends`. Such an edge used to stop the command with an error saying the address matched no section.
- 821226f: Keep a front-matter opt-in on the syntax tree, with the source range of `metadata.ail`, the version, and each `ail.depends` item.
- 8844a25: Keep each grammar part of a bold Identifier on the syntax tree, with the source range of both `**` marks, the letters, the number, and each dotted number.
- a2bb769: Record the source range of a bold Identifier on an instruction file's syntax tree, so a rename or delete of that label uses the range instead of searching the file.
- 9b1f4ec: `instruction init` keeps a file's line endings and leaves a link's title out of `depends`.
- 9cc1790: `instruction init` opts in a file with underlined headings, and proposes no `depends` for a link inside code.
- e6a5df4: Rename, move, split, and merge keep every `depends` edge that goes through the changed section, such as `#api/references` when `api` is renamed. They used to report success and leave such an edge pointing at nothing. They also change the section the address names when another has the same id, stop when an edge would become ambiguous, and keep each file's line endings.
  
  A section moved to the file root is no longer placed inside the last section, and a section can be split at a heading that already has the new id.
- 83851e6: Read an annotation key as a bare name or exactly one `tool.key`. A key with more than one dot is a malformed part, and `isPrefixedKey` is true only for that one-dot form.
- 19e0654: Keep the label-end that closed a bold Identifier on the syntax tree, so a declaration records the follower as well as the id.
- 6c11b85: The instruction language reads list items and annotations indented with tabs, which it used to skip without a word.
- c4fda6e: Keep an opted-in file's version as its dotted numbers on the model, beside the version as written.
- 23b6847: Restore every named file when an across-files instruction rewrite fails while writing.
- eba4b72: `instruction rename`, `delete`, `move`, `split`, and `merge` read their result back and write nothing when an edge or a mention would name nothing, or another section or entry than before. Such a change stops with the new `broken-edge` error, or as ambiguous.
  
  They also work where they used to break a file: an id with a namespace, an underlined heading, a code block fenced with four backticks, a managed region at the end of the file, and a split whose section has more headings after the new part. `delete` refuses while an address goes through the id, and `rename` accepts an id another parent already uses.
- d69440a: Teach the `instruction` skill to refuse deleting a declared id when a named other file still has a `depends` edge that names it.
- 5f84a1b: The `instruction` skill loads more reliably when you ask whether you edited a section a plugin added.
- 15c32f2: Teach the `instruction` skill that commands follow mentions such as `[#setup]` as well as `depends` edges, and to split or merge a section with the edges and mentions of other files following.
- ab057c0: Teach the `instruction` skill to move a declared section and rewrite every `depends` edge of a named other file that named a moved declaration.
- ecbdf03: Teach the `instruction` skill to rename a declared id across the other files the author names with `--also`.
- 2759403: Teach the `instruction` skill to trace a declared id across the other files the author names with `--also`.
- 1d18315: Reject an `instruction split --edge` file that was not named with `--also`, and write nothing.
- 59c3013: Match an `instruction split --edge` file path to `--also` after resolving `.` and `..`.
- 36505a5: Rewrite a `depends` edge that named a declaration in the second part to that declaration's new id path.
- e35bd72: Keep each grammar part of a `depends` target on the syntax tree, with the source range of `ref:`, the name or path, `#`, and the address.
- 08a07d2: Rename, move, split, and merge report `unlocated-edge`, with the file and the target, when a `depends` edge cannot be found as written. They used to say that no section matched the address.
- 492fa28: `instruction check` warns (`unreadable-annotation`) about an `ail` comment with nothing in it that can be read, such as `<!-- ail a.b.c: x -->` or `<!-- ail id -->`. Such a comment was skipped without a word.
- 0107cb3: Keep `skill check` from treating a declared `depends` comment as a shared link.
- 24e89aa: `skill check` no longer warns (INL-8) about a link that the `depends` of a section without an id lists.
- 5e88e5b: Opt the `skill` skill in to the instruction language, with section ids and declared reads.

## 2.29.0

### Minor Changes

- dd191d6: Tag the agent instruction language's annotations with `ail`, let paragraphs and list items carry ids and edges, and give other tools their own prefixed keys. An annotation is an HTML comment that starts with the lowercase word `ail` and a space, such as `<!-- ail id: impl-notes; depends: #setup -->`; a comment without the tag, such as another tool's `<!-- toc: false -->`, is never read. A file opts in with `<!-- ail 1.0 -->` before its first heading, or `metadata.ail: "1.0"` in its front matter, and its file-wide edges are `metadata.ail.depends`. A paragraph or list item takes an `id` and `depends` from an annotation right after it (for a list item, on its own indented line at its end), and is reached as `#<section path>/<entry id>`; entry ids may hold `.`. A bare key belongs to the language, and a prefixed key such as `sdd.state` belongs to the tool it names and never warns. `instruction check` fails a duplicate entry id, an entry id that matches a nested section, and an edge from an entry that names nothing, and warns of a bare version where none counts. An entry is an annotated paragraph or list item, and a key is one `key: value` part of an annotation; the model holds them as `entries` and `keys`. This is a breaking rename while the language is experimental: the model field `entries`, which 2.28.0 published for annotation keys such as `toc` or `sdd.state`, is now `keys` (type `InstructionKey`), and `entries` (type `InstructionEntry`) now holds paragraphs and list items, each with its source range, so a consumer that read `entries` for keys must read `keys`. `instruction find` and `findInstructionSection` return an entry like a section, with its source range and text, and match an address as an edge does, so an address ambiguous for an edge is ambiguous for find too. Two entries that would get the same address are a duplicate, an entry id is a name that starts with a letter and joins non-empty parts with `.`, and a tagged comment that follows nothing it can describe is skipped, with an `unplaced-annotation` warning from `instruction check`. The published JSON Schema describes entries and keys. `enhance` writes only the tagged forms. This is experimental and has no backward compatibility: the untagged comment and `metadata.instruction-lang` are no longer read, so rewrite files that use them ([#726](https://github.com/cyber-uni/cyber-agentkit/issues/726)).
- e236db7: Add `instruction format`, which puts opted-in agent instruction files in canonical form in place, so a diff after an agent's edit holds only the real change ([#660](https://github.com/cyber-uni/cyber-agentkit/issues/660)).
  
  - An element's annotations become one `ail` comment after it: `id` first, then `depends`, then the other keys as written, with one space inside each part. A heading's annotation sits after one blank line, with one blank line after it. A paragraph's or a list item's annotation sits on the line right after it. The file's own `<!-- ail 1.0 -->` goes before the first heading, followed by a blank line. The form is the one Prettier writes, so the two do not undo each other's work.
  - Wording, front matter, criterion markers, comments that are not annotations (a managed region included), the byte order mark and line endings are kept.
  - It takes files and folders. A folder walk inside a git repository skips files git ignores. A file that does not opt in is skipped.
  - A file is left as it is, with its problems reported, when `instruction check` would fail on it (an invalid or duplicate id, an edge to nothing), when an annotation is misplaced, when one element has the same key in two annotations, or when formatting would change what the file parses to.
  - `--check` writes nothing, lists each file not in canonical form, and fails, for CI.
  
  The language now also reads a heading's annotation on the first non-blank line after the heading, so a file Prettier has formatted keeps its section ids. The rest of the toolkit follows:
  
  - Reference composition reads a section's id after a blank line, so a formatted plugin section keeps its id when a project layer patches it, and composed output is in the canonical form.
  - `enhance` accepts a section in the canonical form, and adopt, add and a rewrite leave it there: the id joins the section's existing `ail` comment instead of a second one.

## 2.28.0

### Minor Changes

- 12c8263: Check an agent instruction file and print a section by id. `cyber-agentkit instruction check <file>` reports the structural problems of an instruction file: a duplicate id, an id that is not a name, and an edge to nothing fail it (exit 1); an extra id, reserved syntax, text after an annotation, an annotation key the language does not know, and a key of the language placed where it has no effect are warnings, and a managed region at the end of an `AGENTS.md` or `CLAUDE.md` is reported as an `info` line that fails nothing; a file that does not opt in passes. `cyber-agentkit instruction find <file> <id>` prints the section that declares the id, found by id so it survives a reworded heading; the first section wins when an id is declared twice. The library exports `findInstructionSection(text, path, id)` and `checkInstructionFile(text, path, lookup?)`.
- 8777bf5: Name a wording for `cyber-agentkit instruction compare` by the section's id, such as `AGENTS.md#commits`, in a file that opts in to the instruction language. The comparison finds the section by its id, so it still finds it after the heading is reworded, and the default cases file and the saved results go under the section's full id path as nested folders (`commits/refs.yaml`), so they stay with the section. Switching an existing comparison from its heading name to its id leaves the earlier cases and results under the heading's name; move them or pass `--name`. A top-level id and another section's heading can give the same name. An id path or a trailing part of one works as it does for `instruction find`, and an address that matches sections under different parents fails and lists each full id path. A name that matches no id but matches a heading still finds that heading's section, and a file that does not opt in is looked up by heading as before. A section named by heading keeps its cases and results under the heading anchor.
- 9a529ac: Offer a plugin's newer `AGENTS.md` section wordings, one section at a time, and write only what the owner approves. The new `enhance` skill and `cyber-agentkit instruction enhance <file> --root <plugin root>` plan one action for each plugin section: `offer` the newer wording merged with the owner's own sentences, `add` a section the file lacks, `ask` when the owner's edits collide with the plugin's, or leave the owner's own sections alone. A section is found by its id, so a reworded heading does not hide it, and a file that does not opt in is written only when the owner approves opting it in. A section file names where it belongs (`destination: global` or `repository`) and keeps the plugin's coverage test (`covered-when`) and staleness guidance (`stale-when`) in its front matter, as metadata that is not part of the wording, and the global agent instructions file, which the skill always passes, is read to report a section already there. `enhance` offers to opt an `AGENTS.md`, or the global agent instructions file, in to the instruction language, and to give an id to each section it recognises as a plugin's because its heading matches and its text equals the plugin's current or an earlier wording (`--adopt <repository|global>`); a section matched by its heading alone is tagged only when the owner confirms it (`--confirm <file>=<key>`), a declined offer leaves the file as it was, and a file that already opts in is offered the same tagging. A file with front matter is opted in through the `instruction-lang` key there. A section that belongs in a global file that does not opt in is reported as belonging there, with the destination's reason, and the owner may opt that file in with the section added, or choose the repository's `AGENTS.md` instead (`--to <key>=repository`). The library adds `planEnhance`, `applyEnhancement`, and `enhanceInstructionFiles`; `judgeSections` now answers each section's `found` and `merged` text.
- 7512f08: See what the sections of an agent instruction file depend on, and what a change would make stale. `cyber-agentkit instruction explain <file>`, for a file that opts in to the instruction language, shows for each section what it reads directly, what it reaches through other sections and files, what depends on it, and what a change to it would make stale: other sections and, in a skill, the eval scopes and cases that read it. The file's root lists this by each part of it a scope reads, the description included, and a file in an eval case's own files lists that case, in its own skill or in a skill whose fixture holds it. The lists are for an edit that adds, removes, or changes no id, edge, link, router row, or heading; where a list can hold more than one edit would make stale, the output says so, and a file outside any skill says that skills which load it by a reference name, or hold it in a case's own files, are not searched. An edge that does not resolve is shown with the reason, and a file of no skill shows each section and what depends on it. `--section <address>` narrows the output to one section, with the address as `instruction find` takes it. `--case <name>` prints everything that eval case's scope reads, the same inputs `skill test` hashes to decide whether the case is stale, each section named by its file and full id path, each input marked when it is read whole or at its root only, each edge that did not resolve, and the case's own definition (its entry, its rubrics, and its files folder, setup script, and stubs when it has them), which `skill test` hashes with the case; it works for a file of a skill only, and for a skill that has not opted in it prints the inputs `skill test` uses for such a skill. `--format json` gives the file's parsed model beside the same facts. A file that does not opt in, an unreadable file, an address no section matches, an ambiguous address, an unknown case, and a file that belongs to no skill each fail with their own code, and the command changes no file.
- 3ba606d: `cyber-agentkit instruction find` now says which section it found. Its text output opens with `id path: <full id path>` (as `buddy-agent-harness:delegation`, or `plugin:parent/child` for a nested section; the plugin namespace is its prefix), then a blank line before the section's text. `--format json` adds `idPath`, `sectionId` (the bare id), and `namespace` (`null` for the owner's own section). A short address such as `delegation` therefore tells a tool which plugin claims the section and gives it the full id path to use in a later call.
- f8d1f83: Keep and require the retired wordings of a plugin's AGENTS.md sections. A plugin declares one folder in its own `plugin.json`, at `extensions["org.cyberuni.cyber-agentkit"].sections`; the folder holds each section's text `<id>.md` and its history `<id>.history.md`. `cyber-agentkit instruction history retire <id> --reason <text>` adds the section's current wording to its history as the newest entry (using the `prose-update` history shape) and leaves the section for you to edit. `cyber-agentkit instruction history check --base <git ref>` is for CI: it fails, naming each section, when a section's wording changed since the baseline and its history's newest entry is not its wording at the baseline; a new or removed section requires nothing, and a baseline git cannot read fails with its own code and writes no file.
- 2d6b3ba: Judge each plugin section of an `AGENTS.md` against its plugin's history. `judgeSections()` and `judgeInstructionFile()` return, for every section a plugin declares, one of six verdicts: `current` (the current wording, possibly with sentences the owner added), `outdated` (a retired wording, unchanged), `edited` (a retired wording the owner changed, with any collision), `owner's own` (shares no sentence with any wording the plugin shipped), `can't tell`, or `missing`. A section with no history is judged against its current wording. A section is found by its id, so a reworded heading keeps its verdict. A file that does not opt in, a plugin section held twice or where a plugin section is not accepted, a history with entries that do not parse, and a section file that is no well-formed section are reported apart from the verdicts. `cyber-agentkit instruction judge <file> [--root <plugin root>]...` prints the same result as data and changes no file.
- b8ae579: Read an agent instruction file into a model. `parseInstructionFile(text, path)` reads an opted-in Markdown file (`metadata.instruction-lang` in frontmatter, or an `<!-- instruction-lang: 1.0 -->` comment before the first heading) into its sections, section ids, `depends` edges, the text each section owns and reaches, and the problems it found, and returns `undefined` for a file that does not opt in. An `AGENTS.md` or `CLAUDE.md` that opts in, by the comment or by the frontmatter key, may carry a plugin's namespace on its section ids, and a section ends before a managed region at the end of the file (a `<!-- name:begin -->` and `<!-- name:end -->` pair), which the model reports as an `excluded-region` problem. It is lenient: unknown annotation keys are kept, other comments are skipped, reserved syntax stays plain text, and a duplicate id or an unresolved edge is reported in the model. `resolveInstructionEdges(model, lookup)` resolves edges into other opted-in files. `instructionModelSchema` is the JSON Schema of the model.
- 4eded25: A plugin's section in an `AGENTS.md` or `CLAUDE.md` can now carry the plugin's name on its id, as
  `<!-- id: buddy-agent-harness:delegation -->`, so two plugins can each keep a `delegation` section without a
  duplicate-id failure. Only those two files take a namespace, and only when they opt in with the comment form. A
  namespaced id in any other file fails `instruction check` as an invalid id.
  
  An address may leave the namespace out. `instruction find` and edges resolve it when one section matches, and report
  it as ambiguous, listing each full id path, when several do. An address equal to a section's full id path wins over
  sections that differ from it only by namespace, so `delegation` names the owner's own section. A top-level `b` beside
  a nested `a/b` stays ambiguous for `b`.
  
  Each section of the model gains an optional `namespace`, and the published JSON Schema describes it. `instruction
  compare` keeps a namespaced section's cases and results under an `@<plugin>/` folder. Every file that was valid before
  stays valid and names the same section. The agent instruction language is experimental.
- 30c6fbb: A layered reference keeps the agent instruction language's section annotations. Composition now keeps a section's one-line annotation comments, such as `id` and `depends`, on the lines right after its heading, and reads a merge marker next to them. When a `patch` or `combine` changes a section's text, nested sections included, a layer that writes no annotation keeps the lower layer's, and a layer that writes any replaces them except the `id`, which stays unless the layer writes its own, so a layered reference is read by its sections and their edges. Composed frontmatter merges `metadata` one level deep: an override's `metadata` adds or replaces single keys, so `reference load --metadata` now keeps the lower tiers' `metadata` keys an override does not set, and a `metadata` that is not a mapping adds nothing and warns. `skill test` reads whether a named reference opts in from its composed frontmatter, under `metadata.instruction-lang`; the opt-in comment no longer counts in a file that has frontmatter, unless that frontmatter holds only the record keys the `reference` commands write, such as `notice`, `merge`, and `extends`; frontmatter that is not a valid mapping counts as none, and a block may close with `---` or `...`. A reference held in one file reads the same in `skill test` and `instruction explain`, which reads each layer of a layered reference on its own. An opted-in named reference adds its composed frontmatter, except the description, to the inputs of the cases that read it. No shipped skill's inputs change.
- c117fcb: Scope section ids to their parent and address them by id path. An id is now unique only among the sections under the same nearest ancestor that has an id (or under the file root), so two `References` subsections under different parents are no longer a duplicate; the same id under one parent is still a `duplicate-id`. Each section with an id gains an `idPath` in the model and its JSON Schema (`commit-discipline/references`), and an edge or `find` address may be an id, an id path, or any trailing part of one. An address that matches sections under different parents is ambiguous: an edge to it is unresolved with the new reason `ambiguous` and the check fails listing each full id path, and `instruction find` gains an `ambiguous` answer (`section-ambiguous`, exit 1) that lists the candidates and prints no section. Every file and edge that was valid before still resolves to the same section. Recorded skill-test results for a section nested under a parent with an id go stale once, because the input is now named by its full id path (`SKILL.md#style/tone`).
- 6ea67db: Check the structure of a skill that opts in to the instruction language. When a skill's `SKILL.md`, or a file under its `references/`, opts in, `cyber-agentkit skill check` adds an `instruction-language` aspect with checks of its own, all critical: INL-1 (the file parses into a model, and its ids are names), INL-2 (a section id used twice under one parent, or a criterion id twice in a file), INL-3 (an edge whose address matches more than one section), INL-4 (an edge that names nothing), INL-5 (a `SKILL.md` that routes to command files has a section with the id `commands`), and INL-6 (a `SKILL.md` of a skill with an eval suite has a section with the id `done-when`). A skill that does not opt in gets exactly the checks it had.
- 8585939: `skill test` reads an opted-in skill's eval scopes through its declared `depends` edges. When `SKILL.md` declares `metadata.instruction-lang`, each scope counts only what its edges reach, a section with its whole subtree, instead of the `##` sections its text names by heading.
  
  - An opted-in Markdown reference counts the way the `SKILL.md` root does, whether it is linked by path or loaded by name: its front matter, the text that no section with an id owns, and what its own edges reach. A section with an id counts only when an edge reaches it.
  - An edge can name a reference loaded by name as `ref:<name>` or `ref:<name>#<id>`.
  - A file that does not opt in still counts whole.
  - A front matter `description` counts only for triggering.
  - Editing text that no edge of a scope reaches leaves that scope's cases fresh, and the report lists them as "fresh by section".
  - The report lists each edge that does not resolve.
  - Expected entries record whether a scope was hashed by heading or by edge, so opting in or out reruns the cases.
  
  A skill that does not opt in hashes exactly as before. `parseInstructionFile` reads a `ref:` item as a reference edge that carries the reference name, and `resolveInstructionEdges` takes an optional lookup by name to resolve it.

### Patch Changes

- ce87bf8: Teach the `instruction` skill the `judge` command. The skill now says when to run `cyber-agentkit instruction judge`, what each of its six verdicts (`current`, `outdated`, `edited`, `owner's own`, `can't tell`, `missing`) means, and what to offer for each, such as `instruction enhance` for an outdated section, and where a check or `doctor` reads the verdicts from the library.
- 54d69e8: Read worktree leases written before the rename to cyber-agentkit. `parseLeaseReason` also accepts a lock whose `library` is `@cyberuni/agent-harness`. Such a worktree now classifies as `self` and leased, so `acquire` and `pruneWorktrees` leave it to its holder, and `release()` clears it instead of returning `lost`. New leases still record `cyber-agentkit`. `LeaseReason.library` now types either tag.
- 63f3934: A `patch` layer keeps the text of a nested section it repeats with no text of its own, at any depth, as it already did for a top section. Before, a patch of a section two levels down, such as `# Guide`, `## Area`, `### Voice`, left `## Area` with no text, and a merge marker on `### Voice` warned `marker-unmatched` though the lower layer holds it; a nested heading repeated with nothing under it came out empty. Such a section now also keeps the subsections the layer does not name, and a marker on a deeper section applies to the lower section it matches, warning only when nothing below matches it. A subsection the layer gives text of its own still replaces the lower one whole, as before.
- 7bca315: `skill test` now records as a run's `actualModel` the model of its main loop, read from Claude Code's session transcript, instead of the model that counted the most input and output tokens. Before, a case that started a subagent or ran a helper on another model could report that model, so `modelChanged` listed cases whose runs never changed model, such as a Sonnet run recorded as Haiku. A subagent's model is no longer recorded at all. When the transcript cannot be read and the run called more than one model, that run records no model rather than guess ([#700](https://github.com/cyber-uni/cyber-agentkit/issues/700)).
- bb6e57e: `skill test` now marks a case stale when a file that a named reference links, or a reference that it loads by name, changes. Before, only the reference's own text counted. The walk resolves a relative link against the reference's own folder and continues through what each file links and loads, for a reference that does not opt in to the instruction language.
- 84181fc: Make `skill check` and `skill migrate` hash a case's inputs the way `skill test` does: they now follow the files a named reference links, so the stale-case check no longer reports a case stale over a linked file that did not change, and a migration no longer records hashes that the next `skill test` finds changed. The three take the options that resolve a named reference from one function, `runReferenceOptions`.
- 7a2e4e9: A `skill test` stub with `replies` now answers the call it is given on standard input, counting the earlier calls from its own record, instead of the last call in the run's Skill call log. Before, a run that made two calls to the same stub before it ran either script got the second call's reply for the first, and a once-only (`nth: 1`) patch was applied twice and failed with "patch does not apply". The log's last call is used only when standard input is empty, and an entry whose file changes were already made is not picked again for a later call ([#701](https://github.com/cyber-uni/cyber-agentkit/issues/701)).

## 2.27.0

### Minor Changes

- 2a589ab: Show a weighted category score and its coverage in `skill test` and `skill report`.
- 8dd0e09: Detect Grok Build as harness `grok`, distinct from Cursor. `detectHarness()` reports `grok` when `GROK_AGENT` is `1`, even if `CURSOR_AGENT=1` is also set. `installedHarnesses()` finds `grok` from a `grok` executable, and does not treat Grok's `cursor-agent` alias as Cursor.
- 272a16b: Run `skill test` heaviest category first, stop later phases on an unmarked weight-5 failure, and have `--estimate` price that prefix.
- 5d2f69a: Leave the last saved result of `skill test --batches all` holding every case that command ran, or the prefix that finished when a usage limit stops it.
- 70e3d15: Spot-check each lighter `skill test` phase: run every load-bearing case, then a budget prefix of the rest. Leave that sample partial and out of the expected result. The heaviest phase still runs whole.
- 7dc8269: `skill triage`, `skill rescore`, and `skill accept` read the newest saved result that ran a case, and name that result. `--result <file>` reads one saved result.

### Patch Changes

- ae563a0: Record `skill test` results as the portable model tier (`mid` when none was named) or a versioned ID, never a harness family alias such as `sonnet`.

## 2.26.0

### Minor Changes

- 2117b9c: A skill test case no longer goes stale when an annotation changes: `fails` and its reason, `notes`, `comment`, `priority`, and `edges`. Only a case's behavioral fields are hashed. A case accepts free-text `notes`, and `skill test` warns about a field no list classifies. A case that carried a `fails` mark is stale once, as its hash changes.

## 2.25.0

### Minor Changes

- 0ca42a4: `skill test` recovers from a usage-limit stop and keeps a large test within its budget. `--resume` now works after the stopped test saved `evals/**/expected.json` entries of its own, which it refused with `resume-changed`. `--accept-passing` writes an entry only for each case that passed, so a failing or stopped run keeps every passing case and a plain rerun covers the rest. A test over its budget splits into batches of whole cases within `--batch-cost` and `--batch-runs` (the budget by default): it runs the first batch, saves its passing cases, and prints the line for the next, while `--batches all` runs every batch and stops cleanly at the usage limit. `--estimate` lists the batches.

### Patch Changes

- 10e9b23: A `skill test` stub now keeps the replaced skill's other front-matter fields, such as `metadata` and `user-invocable`, so a lookup by what a skill declares finds the stub as it finds the real skill. Only the body is replaced; `name` and `description` are unchanged. Fields that change how a skill runs (`allowed-tools`, `hooks`, `context`, `agent`, `model`) are still left out.

## 2.24.0

### Minor Changes

- ea8d2a7: The package ships a `llms.txt` beside its bundled `docs/`. Its links are relative to the bundled pages (`./docs/<page>.md`) and it carries no Base URL, so they resolve offline inside `node_modules` and match the installed version. `docs:sync` writes it and `docs:check` fails when it is stale.

### Patch Changes

- 8dfe6bb: The bundled Skills overview explains both purposes of a skill's `description`: the trigger prose the agent reads, and the first sentence the user sees in the slash-command menu. It states the 100-character first-sentence rule and no longer recommends a "Use this skill when" lead-in.

## 2.23.0

### Minor Changes

- d5f0848: `skill test` cases can set their own turn cap. An outcome case in `evals.yaml` takes `turnCap`, a whole number of turns, beside `costCap`, so a case that drives several skills is no longer stopped at the fixed 20. A run that uses up the case's own cap says so in its error.
- f8c1ddb: `reference docs <query>` prints the few documentation sections that match a question, each with its heading path and site URL, plus the installed references they name, in under 3,000 characters. It reads the hand-written pages now bundled in the package (`docs/`, copied from the site's content), so it works offline and answers for the installed version. It runs no model and writes nothing. The `reference` skill gets a Docs route, `/reference docs <query>` (#608).
- 6140241: A skill test stub's reply, or a `replies` entry, can carry the file changes the real skill would make: `patch` (a diff file, applied with `git apply`) or `files` (a folder copied over the run folder). They are applied when the reply is picked, before the caller reads it, so a caller that checks its callee's work with `git diff` or the tests finds the reply true.

### Patch Changes

- 7225db7: `skill test` puts the run's `.skill-test/bin/` first on `PATH` inside the model's own Bash tool too, not only for the setup, the script checks and the process environment, so a command stub the setup writes there is found when the model runs it (#602).

## 2.22.1

### Patch Changes

- 09b77d6: A `skill test` stub's body now says its text is what the call returns, so the skill under test goes on with its task instead of ending the run with the stub's text.

## 2.22.0

### Minor Changes

- 209f0a8: Every reference file now carries a `notice` in its frontmatter, saying the file is one tier of a reference and to resolve it with the `reference` skill. `reference defaults`, `create`, and `customize` write it, `load` never prints it, `check` warns `notice-missing` on a file without it, and `migrate` adds it. `skill check` gains SHP-27, a warning for a skill that links a file of a reference it loads, such as `[default](references/<name>.default.md)`, which invites agents to read the file instead of loading the name.
- 4224183: `skill test`: a case's stub can pick its reply by the call. Give the stub `replies`, a list of
  `{ matches, with, nth, reply }` entries, plus a `reply` for a call that no entry answers. `matches` and `with`
  read the call's arguments the way the skill checks do. The first entry that holds for a call gives the
  reply. An entry with `nth` holds only for the nth call that fits it. A `reply-file` can stand in for any
  `reply`. A stub given as a path behaves as before.

### Patch Changes

- 91c2bb5: `skill check` no longer reads a link quoted in an inline code span as a real link, so SHP-2 stops failing on an example such as `[default](references/<name>.default.md)`.

## 2.21.0

### Minor Changes

- 8126ea3: `skill test` adds built-in skill-call checks over the run's skill-call log: `skill-called` and `skill-not-called` (`{ skill, with, matches, count, min }`, and `first: true` on `skill-called`) and `skill-before` (`{ first, after }`). A name matches with or without the plugin prefix, a stub's name matches its calls, and a failure lists the run's skill calls ([#583](https://github.com/cyber-uni/cyber-agentkit/issues/583)).

### Patch Changes

- db3e79d: `skill test` puts each skill's `evals/` folder back into a run's plugin copy once the run ends and before its checks run, so a `script` check that calls a helper at `$SKILL_TEST_PLUGIN/skills/<skill>/evals/...` works again. The agent under test still never sees `evals/`, and the placed folders stay out of the copy's `git status`. Checks are decided differently, so outcome baselines recorded before this change run again.

## 2.20.2

### Patch Changes

- a33b373: `skill test` no longer fails with `call.split is not a function` after its runs when promptfoo's Claude Agent SDK provider lists a baseline run's Skill calls as objects (#579). The provider now lists only the calls its own log recorded, the run summary reads an object call by its name, and a result whose baseline keys cannot be built is still saved, with a warning, so no finished run is lost.

## 2.20.1

### Patch Changes

- 702fb91: `skill test` now records the model each run actually ran on, not only the alias or `default` it was given. A Claude Code run records the model ID it reports, such as `claude-sonnet-5-5` for `sonnet`. The result and each expected entry keep it as `actualModel`, next to `model`, and the text report shows it after the model name. Before it reuses a baseline, the test asks Claude Code which model each name stands for now. Claude Code answers when a session starts, before any model call, so the check costs nothing. The baseline key is built on that model ID. When a new model takes over an alias, or the harness's default moves to a new model, the baseline runs again, and `baseline rerun:` says `model changed`. The warning that compares results reads that as a change of model too. Codex reports no model, so its runs are keyed by the name passed, as before: the result records `modelRecordedBy: "name"`, and the report says the model was recorded by the name passed. A baseline recorded before this release holds no model ID, so it is compared by the name passed and reused as it is. Its entry then records the model ID, and is keyed on it from then on.
- 46a032f: `skill test` leaves each skill's `evals/` folder out of the plugin copy a run loads, and out of the installed copy of a skill that is in no plugin, so the agent under test can no longer open `evals.yaml` and read the checks it is graded on. A case's `files`, `setup`, and stubs are still placed from the original. The baseline key already left every skill's eval folder out, so no recorded baseline reruns because of this change.

## 2.20.0

### Minor Changes

- 4362848: `skill check` grades a missing done condition as a warning, for every skill: it costs `skill test` the criteria it grades, not the skill its working. CRI-1 is now declared `[script, warning]`. A skill with no `## Done when` that states its done condition in prose, in any language, passes CRI-1 when `/skill check` reads it, and CRI-2 warns that the criteria have no `C<n>` IDs, so `skill test` cannot grade them; `fix` restates the prose as items. The check script alone, as in CI, cannot tell prose and reports CRI-1 failed as a warning.
- 2ff3501: `skill check` grades a missing piece by what it is for, whoever wrote the skill. A check stays critical only when the skill needs the piece to work, to be safe, or to run the eval cases it already has. A piece that only `/skill`'s own workflow uses is now a warning.
  
  - An unlinked file under `references/` is its own warning, SHP-26. SHP-2 keeps only links and names to files and anchors that do not exist, which stays critical.
  - SHP-7, which wants `SKILL.md` in its own folder under a `skills` root, is a warning.
  - TRG-5, which wants a name-only description to read exactly `By name only` or `Partial Skill: …`, is a warning.
  - INT-1 counts the opening of the `SKILL.md` body as the Intent when the skill has no `README.md`.
  - RES-1, which wants a `## Research` section in `README.md`, is a warning, and a research section under another heading, such as "Prior art", counts.
  - A skill with no eval file warns VER-20 and skips every other Verification check, where VER-1 used to fail as critical. The warning names a file under `evals/` in another format, such as an `evals.json`. VER-1 still fails as critical when the eval files that exist break the format.

### Patch Changes

- deae36d: `skill test` adds only the missing baseline runs when the run count grows. The run count is no longer part of a case's
  baseline key, and the expected entry records how many baseline runs its counts are over. A test with more runs than
  recorded makes only the rest and adds their counts and cost to the recorded ones; `--estimate` counts only those. A
  test with fewer runs reuses every recorded run, and judges `baseline-passes` by their pass rate. The report says how
  many baseline runs were reused and how many were new.
- 2380a3a: `skill test` keys a case's baseline on only the other skills its runs called. Every skill's name and description stay in the key, since the harness lists them to every run, but another skill's body, references, scripts, and assets count only for a case whose recorded baseline runs called that skill. A change to a skill no recorded baseline called no longer reruns the baselines of every case in the plugin. Each run records the skills its Skill calls named, the result lists them per case under `baselineCalls`, and an expected entry records the hash of each called skill's folder under `hashes.baselineSkills`. When a called skill changes, `baseline rerun:` names it, as in `skill code changed`. A run that reads another skill's files without calling it is not caught, a known limit.
- 1983e96: `skill test` reuses a case's baseline runs across more changes. The baseline key's plugin part now covers only what a run without the skill can load: the plugin's manifests, its other skills, and its other components. It leaves out source, tests, lockfiles, build configs, the plugin's own README and CHANGELOG, every skill's eval folder, `package.json` fields Node does not read, and the `version` in `plugin.json`. The provider part is now a version number, bumped only by a provider change that can alter a run's result, instead of a hash of the provider's source. When a case's entry holds baseline runs it cannot reuse, `--estimate` and the text report print `baseline rerun:` with the reason, such as `plugin, model changed`, and the result lists it under `baselineRerun`. An entry records the hash of each key part beside its key under `hashes.baselineParts`.
  
  The key's form changed, so every baseline recorded before this release runs once more on the next test. Its entries then record the new key and its parts.
- f30083a: `skill test` no longer reruns a case's baseline when only how it is graded changed. The baseline key's case part now covers only what a run sees: the case's prompt, files, setup, and stubs, not its checks, rubrics, criteria, or marks. Each criterion's checks are hashed apart and recorded under `hashes.baselineGrading`. When only a `judge` check changed, or a new criterion is graded by a judge alone, the case's saved baseline replies are graded again with judge calls, as `skill rescore` grades them, and no baseline run is made. `--estimate` says `baseline regrade:`, the result lists the case under `baselineRegraded`, and the text report says `baseline regraded:`. A changed criterion with any other check, such as a `script`, file, or text check, needs the run itself, so the baseline runs again and `baseline rerun:` says so. If the saved replies are gone, the baseline also runs again, and the reason says that too.
- d038db1: `skill test` no longer runs an outcome case left with no criterion to check. It lists the case in `notRun` as skipped, with the criterion and the case that dropped it, and `--estimate` lists it under `skipped` and counts none of its runs. When one case cites a criterion with no `checks` for it while another case gives it checks, the not-tested reason names the case missing them, and `missingChecks` lists it. A run that checks nothing is logged as `not checked`, never `pass`.

## 2.19.0

### Minor Changes

- 2d2a1e4: `skill test` reuses an outcome case's saved baseline runs when nothing a run without the skill depends on changed: the case's definition, files, setup, and stubs, the shared eval settings, the run count, the plugin without the skill, the harness, the model, and the judge. The result names each reused baseline with `baselineReused`, and the estimate prices the runs it skips. A new `--no-baseline` option runs only the arm with the skill. Its result records `noBaseline: true` and reports no `baseline-passes`, and `--estimate` prices it that way.

### Patch Changes

- 53209e4: `skill test --accept` of only some cases (a `--case` run, or a run stopped at the usage limit) no longer leaves the previous run's cost, run count, and duration in `expected.json`: the header sums the cost and runs of its entries and names the runs they come from in `totalsFrom`. `--estimate` prices a run with no recorded cost at the average of the runs the entries record, before falling back to the last saved result.

## 2.18.0

### Minor Changes

- 347afaf: A blueprint's solution is optional: `<id>.<system>` (for example `project-tracker.blueprints.github`) is a valid blueprint name that builds on `<system>.capabilities`, and `reference check` no longer fails it for naming no solution. `<id>.<system>.<solution>` works as before, for a system with more than one way to fulfill the interface. The system is always the first segment and has no dot, and a capability registry entry may list either form.
- cf24bc5: `contract:` in a reference's frontmatter is reserved for the contract block, so a reference named `<id>.contract` whose `contract:` is not a mapping, such as `contract: 1`, fails `reference check`. This breaks a reference that used the field for something else. To migrate, rename the old field (for example to `scaffold-contract:`) and update what reads it, then add the `contract:` block with an id, a version, and parties. A reference with any other name is not checked as a contract. The error now says so.
- 6846896: Add the `/dogfood` skill: run a plugin repository's own copy of its plugin in Claude Code, Copilot CLI, Codex, or Cursor, with `on`, `off`, `status`, and `sync` modes and one reference per harness.
- fc47a6a: `skill test` grades the replies a person labeled in `evals/labels.yaml` with the same judge and rubric, reports how often the judge agrees per criterion, warns when that is too low to trust, and shows how verdicts moved when the judge or rubric changed.
- c9780f8: New `reference registry` commands search, list, and show the public registry of interfaces and capability references, and add, update, and remove its entries by pull request or issue after you confirm. Reads use the registry index the docs site publishes, and answer from a kept copy, marked `stale`, with no network. `reference register` still works as `registry add`. The docs site has a top-level Registry page that searches every kind.
- 79c7edd: Add `skill rescore`: grade the saved replies of the last `skill test` again with the current `judge` rubrics and judge, without running the skill, and list each verdict that changed. It writes no result and no expected entry.
- 4d1a17b: `/skill` loads a new reference, `skill.build`, and builds the code a skill ships: at the end of `create` and `update`, and before `test` and `check` run that code. The default tells the agent to work out the project's toolchain from the repository, show the build command before its first run, and run it; it names no specific command. A project customizes `skill.build` at the repository, user, or managed tier to add steps the agent cannot know. A repository-level copy can run any command.
- 54b07ec: `skill test` now records the tokens and time of each run beside its cost, sums them per arm, and reports the cost, tokens, and time per passing run with the skill and without it. It warns, without failing, when a passing run takes twice the dollars or tokens with the skill that it does without.
- 835db81: `skill test` takes `--runs <n>` to run the chosen cases that many times instead of the skill's own count, for one test, so a fix to a mixed-rate case can be verified over 5 runs without editing the evals. The threshold keeps its share of the runs, the result and each expected entry record the count they rest on, and `--estimate` counts the runs chosen.
- 204518c: `skill test` keeps each run's ordered tool calls in the replies file and adds the checks `tool-called`, `tool-not-called`, and `tool-before`, which grade them by rule and name the missing or misordered call.
- d0fe3d9: Add `skill triage`, which says whether a failing eval case is the skill's fault, the case's, both, or no one's, from the saved test result. A script settles whether the runs are a verdict (cap, sandbox, setup), the case's pass rate across saved results, each failed check's pattern against the reply it judged, and the run without the skill; the agent judges whether the reply obeys the instruction. `skill fix` now loads it first for a test failure that has no verdict in the session, and stops for the author when the case is wrong.
- 7c08ae8: `skill test` no longer marks every eval scope stale for an edit to the argument hint or to a shared section of `SKILL.md` that a scope never names. The argument hint now belongs to the trigger scope with the description, a shared section stales only the scopes whose own instructions name its heading (a scope that names none counts every section), and a skill added to the plugin still stales the trigger scope and is named as a new skill of the plugin.
- 43ab443: `skill check` now warns (SHP-25) when a skill repeats a long passage that a sibling skill in the same folder carries, naming the sibling and the passage. A skill that loads a shared reference raises no warning, and the warning never fails the check.

### Patch Changes

- a8a0121: `skill test` keeps the modification times of the plugin copy each run loads. The copy is a git checkout, so the stale-build guard compared its `src/` and `dist/`, found the source newer in copy order, and made every `skill check` and `skill test` inside a run print nothing and exit 1. A skill under test that runs them, such as `skill` itself, now gets their output.
  
  The stale-build guard also skips dot entries, such as the `.claude/` placeholders a run writes into every folder of its plugin copy, which made `src/` look newer again.
- a17403c: `skill test` and `skill check` now stop with a message to rebuild when the library build in a development checkout is older than its source, instead of reporting invalid evals about a file that is fine.
- 1a12591: `skill structure` scores a scope's isolation by its files, not its parts, and leaves out what every routed skill must have: the front matter, the shared text of `SKILL.md` and its `## Done when` section, and the root eval settings. A command laid out in its own instructions file now scores 1 instead of about 0.4, so the 0.5 line can be reached, and splitting a file into `##` sections no longer changes the score. Each scope reports the files it counts beside its parts.
  
  Each part also says whether every routed skill requires it, and the text marks such a part, so its low cohesion is not read as a reason to restructure.
- 720944b: Make `skill update` always run the test estimate and end its report with the `Test budget:` line, even when `test` cannot run, instead of asking the author whether to run it.

## 2.17.0

### Minor Changes

- 3d8dc98: `skill accept` and `skill test --accept` no longer record a failing result as the expected entry of a case that has none yet. `skill accept --allow-failing` records it, with a warning.
- 4c31266: A reference can be a contract: one exact text two parties share, named by its version. A `contract:` block in its frontmatter gives its id, version, and parties, and `reference check` fails a contract whose block is malformed, whose parties are missing or out of order, whose body still carries a version line, or whose customized text keeps the shipped id and version. `reference excerpt <name> <party>` prints the version line and a party's section word for word for a brief, `reference check --since <ref>` fails a contract whose text changed without a version bump, and `reference check-report <name> <file>` checks a report opens with the version line, `Model:`, and `Status:`.
- 05cfd0f: The plugin ships the `delegation.contract` reference, the contract between a skill that delegates work and the agent it delegates to, as a contract at version 1 (`contract: { id: delegation, version: 1, parties: [Delegator, Delegatee] }`). Its `Delegator` section says how to write the brief, to quote the contract with `reference excerpt delegation.contract Delegatee`, and to reject a report `reference check-report` fails; its `Delegatee` section says how to treat the brief and what the report holds.
- 4a82f87: An interface can describe more of an implementation's shape. A section in its `sections` can list its own `sections`, one heading level down, with the same `required` and order rules, and the interface can list `frontmatter` fields every implementation carries, each optionally with a type (`string`, `number`, `boolean`, `list`, or `mapping`). `reference check` runs them on the document a load composes across tiers, so a customization that drops a nested section or a field fails, as the new checks `nested-required`, `nested-order`, `frontmatter-required`, and `frontmatter-type`. `reference create --implements` stubs a nested section as a `###` heading under its section.
- 2700f44: `reference check --plugin <folder>` checks the references a plugin's source folder in this repository ships, each as `<plugin>/<name>` through the plugin's own stack, whether or not the plugin is installed. With names it checks only those.
- a9cee74: The skill skill adds SHP-24, a warning: a script that carries a step's fixed rules has unit tests, one or more per rule. When `fix` moves a step into a script for SHP-3, it writes those tests in the same change and lists the eval cases that checked only those rules as candidates to retire or narrow.
- 86d9de5: `/skill fix` and `/skill enhance` handle each criterion a `skill test` result lists under `baselinePasses`. For each one they draft a harder eval case, where the natural move without the skill breaks the criterion, and add it with `skill case add`. They run it and keep it only when the run without the skill fails it and the skill passes. When the author says the behavior is meant to hold without the skill, they mark the case `guard: true` instead. They never drop or weaken the criterion. `skill test` itself only warns.
- cdab9ed: `skill test` warns about each criterion the run without the skill passes too, at the threshold, in a case not marked `guard: true`. The result lists them under `baselinePasses`, each criterion with those cases, judged case by case so an easy case shows even when a harder one tests the same criterion. The text report adds a `warning: baseline-passes:` line for each, pointing to a harder case or a guard. The warning fails nothing.
- 78ff4b5: `skill test` now saves the expected entry of a stale case that already has one, without `skill accept`, when every run of the case finished, none was a sandbox failure, the case passed, and each criterion it tests (a trigger case: its own rate) passed in at least the share of runs the stored entry records. A criterion that dropped, a case that went from pass to fail, or a run that broke still keeps the old entry until the author accepts. So an edit whose rerun is no worse leaves `skill check` clean, with no VER-18 and no second rerun.
  
  In the `skill test` JSON report, `expectedWritten` is now a list of `{ by, cases }` groups, since one run can write entries for more than one reason; `by` is `accept`, `pass`, or the new `no-worse`.
- 9c25e7f: `skill test` can stub a skill that the skill under test calls. An outcome case's `stubs` maps a skill name to a file holding its reply. Each run replaces that skill, in its own copy of the plugins, with a stub that does no work and gives that reply. A case can then check what was sent in the skill-call log without paying again for the called skill's work. `--backend plugin-eval` runs every case on one plugin copy, so it skips a case with stubs and reports it as not run (`stubs-unsupported`). The new `--sequential` flag runs those cases with one `claude plugin eval` call per set of stubs. On the default backend, `--sequential` runs one run at a time. The `skill` skill's eval guidance now says to test a skill that hands work to other skills this way, and to keep one or two cases on the real skills.
- 20f9d73: `subagentDefinitions(harness)` returns where a harness reads subagent (custom agent) definitions in the project and the user's home, their format and extensions, the fields a definition must set, and what names an agent. `subagentDefinitionsVerified` lists the eleven harnesses whose vendor docs confirm it; Cline and Crush are not among them.
- 7035caf: Add `writeJsonFile(path, value)`, which writes JSON the way the repository's own formatter would. It writes with the indentation `.editorconfig` gives the file, else tabs, and ends with a newline. Then it runs the Biome, Prettier, or dprint configured for the file on it in place, so the file follows the repository's settings, such as its line width, and a file the configuration excludes is left as written. A formatter that is configured but not installed, or that fails, never fails the write: the file stays unformatted and a warning says so.
- 1753943: Bundles shrink when you import only part of the library. The inlined `yaml` is now version 3 and sits in its own file, so a bundler drops it when nothing you import reads YAML: importing only `detectHarness`, `harnessIds`, and `skillsDirectories` bundles to about 7 KB instead of 120 KB.
  
  `engines.node` is now `^22.12 || >=24`, the versions `yaml` 3 supports; Node 22 before 22.12 and Node 23 are no longer supported.

### Patch Changes

- 56398f2: Stop shipping each skill's `evals/` folder in the npm package. Its fixtures include test files the publish gate rejects, and nothing reads them from an installed package.
- 0d14ecc: `skill accept`, `skill test`, and `skill attest` write a skill's expected results with `writeJsonFile`, and `harness add` and `harness remove` write a JSON declaration file with it, so each file follows the repository's formatter and passes its format check with no hand edit.
- 6d95fee: The `dependency`, `instruction`, `prose-update`, and `skill` skills' CLI forwarders now run their `npx` fallback as `npx -y --prefix=<the forwarder's folder> cyber-agentkit@<version>`. Without `--prefix`, `npx` run from the root of a pnpm workspace where only a nested package depends on `cyber-agentkit` took that copy, looked for its command in the root's `node_modules/.bin`, and failed with `cyber-agentkit: not found`.
- da31410: The `reference` skill's `npx` fallback now runs `npx -y --prefix=<this skill's folder> cyber-agentkit@<version> reference`. Without `--prefix`, `npx` run from the root of a pnpm workspace where only a nested package depends on `cyber-agentkit` took that copy, looked for its command in the root's `node_modules/.bin`, and failed with `cyber-agentkit: not found`. The install page says how to run the command in such a workspace.
- 4ba1c2a: `reference defaults` now bundles data references too: it copies a loaded `.json`, `.yaml`, `.yml`, `.toml`, or `.txt` reference byte for byte as `<name>.default.<ext>`, with its metadata file as `<name>.default.meta.md`, checks those copies, and reports orphans of every extension. A Markdown copy now keeps the blank line after its frontmatter, so it matches the plugin's file; existing copies read `stale` once and are rewritten by running `reference defaults` again.
- 02a0463: The `reference` skill now says a plugin should start each reference name it ships with something it owns, such as its own name, as the documentation does, instead of saying every name must carry the plugin's prefix. Its Defaults paragraph links the Kinds of reference page.
- e0cde66: The `skill` skill now loads when a request asks in plain words to fix what a saved test of a skill found, without naming `/skill`.

## 2.16.0

### Minor Changes

- 5427a41: Rename the lowest model tier from `small` to `low`, per civitas decision 0014. `skill test --model` and `--judge`, an
  eval case's `model:`, and the tier table of each headless definition (`low`, `mid`, `top`) now take `low`. `small`
  still runs as `low` for one release, and `skill test` warns `deprecated-tier` wherever it is named; a headless
  definition's `modelTiers` keeps a deprecated `small` key beside `low` for the same release.
- 96fa1cf: A plugin can take over a reference name another plugin shipped: list `<old plugin>/<name>` in the receiving file's `aliases`. `load <old plugin>/<name>` then resolves the new plugin's document with a `reference-renamed` warning naming the new pin, a stale `extends` step points to `reference migrate`, and `migrate` rewrites `extends: [<old plugin>]` to the new plugin for the moved name.
- 3ad03a3: `skill check` SHP-11 now allows a skill's functional spec, `<skill-name>.spec.md`, at the root of its folder beside `SKILL.md` and `README.md`. Any other extra Markdown file at the root, such as `notes.md` or `other.spec.md`, still fails.
- 8e0f96f: `skill test` puts a `.skill-test/bin/` folder in each run's folder first on `PATH`, for the case's setup script, the run, and its `script` checks. A setup that writes an executable there stubs a command the skill calls, such as a `gh` that logs its arguments, so a check can decide the call with the network closed. `.skill-test/` stays out of `git status`. `--backend plugin-eval` does not add the folder.

## 2.15.0

### Minor Changes

- 16d6d8d: Stop `skill test` and `skill check` from letting a model grade its own work silently. `skill test` warns
  `same-family-judge:` when the judge is of the same model family as the runs, such as `sonnet` judging `sonnet` on
  Claude Code. The `skill` skill now says that a failed case never moves its runs or judge to a stronger model: a rerun on
  a stronger tier is a diagnosis the author asks for, reported as its own result. When the session wrote or edited a
  skill, `check` hands its `read` checks to a fresh subagent and names the model that decided them. A subagent that writes
  a skill moves up one tier (`low`, `mid`, `top`) only after two drafts fail `check`.
- da89e33: Add SHP-23 to the `skill` skill's Shape aspect, a `read` warning: a step that briefs a subagent or hands it work names
  the file the subagent reads first, such as `SKILL.md` or the reference the work follows.
- 4b02992: `skill test` lets an outcome case ask for the harness's subagent tool with `subagents: true` in `evals.yaml`, so a skill that hands a step to a fresh subagent, such as a cold review, is tested as it runs in real use. Both arms of the case get the tool. The name comes from the harness's definition (`Agent` on Claude Code); Codex runs have it by default, and a harness whose definition does not say how to give one runs the case without it, with a `subagents-unavailable:` warning.

### Patch Changes

- a62da9b: `skill test` on `claude plugin eval` keeps an outcome case's setup script extension when it copies the script into
  the case folder, so a setup such as a compiled `.mjs` module with a `#!/usr/bin/env node` hashbang runs instead of
  failing with `ERR_UNKNOWN_FILE_EXTENSION`.
- 7d43bab: `skill test` counts a trigger case typed as the skill's slash command (`/<skill>` or `/<plugin>:<skill>`) as fired
  when Claude Code expanded it. Claude Code expands a slash command into the prompt with no `Skill` tool call, so such a
  case was always `not fired`. The promptfoo backend reads the expansion from the run's session transcript, and the
  `claude plugin eval` backend from the commands its trace lists. A plain-language trigger case is still graded by the
  `Skill` call alone. On a harness that keeps no record of a slash command it expands, such as Codex, `skill test` warns
  which trigger cases are typed as one.

## 2.14.1

### Patch Changes

- 9d9b3ca: Stop `reference` from reading every folder below a working folder that is not a git repository. Outside git, project
  folder discovery walked the whole tree, so from a folder of many clones `load`, `list`, and `search` read each clone's
  `.git`, `node_modules/`, and package store and took minutes. The walk now stops at a folder holding `.git`, a nested
  repository or worktree with its own root, as `git ls-files` does inside a repository, and never enters a `.git` folder.

## 2.14.0

### Minor Changes

- 7234491: Warn when a shared section makes one edit re-run every eval scope. The new Shape check SHP-22 of `skill check`
  warns when the shared sections of a skill's `SKILL.md` link a file, or name a reference section, that the parts' own
  instructions use in fewer than all of the parts. It names the link or section, the parts that use it, and how many
  cases an edit to it would re-run, and its fix is to move the text or the link into the parts that use it. It stays a
  warning and hides no dependency. `skill test --estimate` adds the same hint when a single input stales every scope.
- e54928d: Lower the shipped test budget from `$10 or 60 runs` to `$5 or 60 runs`. `skill test --estimate`, the `skill` skill's
  `skill-design.autonomy` default, and the `--budget-cost` help use the new default; a repository that sets its own budget
  is unchanged.

### Patch Changes

- 6955471: Make an edit to one section of a reference stale only the eval scopes that name it. A named reference with `##`
  sections is hashed as its text before the first section plus each section the scope's own text names by its heading, so
  `skill test` re-runs only the cases of scopes that depend on the edited section. A scope that names none of the
  sections, or a reference with no sections, still goes stale on any change.

## 2.13.0

### Minor Changes

- b39a777: Recognize blueprints. An interface whose id ends in `.blueprints` is a blueprint interface, and `reference check`
  fails it, with the new `blueprint` check, unless its cardinality is `many`. A blueprint, named
  `<id>.<system>.<solution>`, builds on its capability reference, `<system>.capabilities`: `check` fails one whose
  capability reference cannot be found, one whose `Needs:` line names a feature that reference has no section for, and
  one whose name has no solution. `reference implementations` leaves a failing blueprint out with the reason, and lists
  each other one with its `system`, its `capability` reference, and that reference's `verified` entries.
  
  Loading a blueprint warns, with the new `feature-unsupported` code, naming the section and the feature, for each
  needed feature the capability reference, as resolved here, marks `**Unsupported.**`; `check` reports the warning and
  does not fail on it. A blueprint whose capability reference is missing still loads, with a warning. Loading runs no
  command and compares no version.
- 6dada14: Recognize capability references. A reference named `<system>.capabilities`, such as `asana.capabilities`, is a
  capability reference: `reference check` reports its kind as `capability` and fails it, with the new `capability`
  check, when its first three `##` sections are not System, Detect, and Verified in that order, or when it declares
  `implements`. It never judges what a section says. `reference create <system>.capabilities` with no `--template`
  stubs the three sections, each saying what it holds.
  
  Add the `**Partial.**` support level beside `**Unsupported.**`. On an interface implementation, a required section
  marked partial counts as present, and `check --trace` and `reference implementations` list each listed section marked
  partial under `partial`, beside `unsupported`. The new `support-level` check fails a `**Partial.**` or
  `**Unsupported.**` mark with no sentence after it, in any reference.
  
  An interface whose id ends `.capabilities`, such as repobuddy's `project-tracker.capabilities`, now passes `check` with
  a `reference-renamed` warning that names its rename to `<name>.blueprints`.
  
  The `reference` skill's Create mode stubs a capability reference and suggests keeping it thin, and its Create,
  Customize, and Load modes cover the partial mark.
- 164424d: Add a capability registry beside the interface registry. Each entry is one system, `registry/capabilities/<system>.md`,
  listing the plugins that ship its capability reference and the blueprints built on it.
  `reference register <system>.capabilities` looks the system up and opens a pull request or an issue adding it, with
  `--plugin` and `--blueprint`. Registering stays optional, and loading never reads the registry. The library exports
  `parseCapabilityEntry`, `readCapabilityRegistry`, `lookupCapability`, and their companions.
- cc5677b: `cyber-agentkit` with no command now reports the harness running here and every harness installed on this machine in one call: `running` (`{ harness, evidence }`, the environment variables that showed it) and `installed` (`[{ harness, evidence }]`, the paths that showed each one), also as `--format json`. `harness` and `candidates` stay as they were. `installedHarnesses()` entries gain `evidence`.
- e00603c: Declare the harnesses you use, for harnesses detection cannot find, such as the Cursor IDE and Copilot in VS Code.
  `cyber-agentkit harness add <id>...` writes the repo declaration (`.agents/references/harnesses.yaml`), or the user
  one with `--scope user`; `harness remove` and `harness list` go with it. The repo and user declarations combine. An
  ID that is not one of `harnessIds` is refused, and the error names the valid IDs.
  
  `presentHarnesses({ all: true })` adds every declared harness with source `declared`, and each entry gains `sources`,
  so a harness both detected and declared is listed once with both. `declaredHarnesses()` reads the declarations.
  `cyber-agentkit` with no command reports `declared`, and `skill doctor --all-harnesses` checks each declared harness
  and marks every report `detected: <source>` or `declared`.
- d98aabd: A skill declares the references it loads in its `SKILL.md` front matter, under the Agent Skills `metadata` map:
  `metadata.references` for reference names and `metadata.reference-interfaces` for interfaces, each one string of
  names separated by spaces. `reference uses`, `skill doctor`, and `reference defaults` read these lists, so they find a
  skill's loads whatever language it is written in. A skill that declares neither is read instead: each backticked name
  that resolves to a known reference counts as a load, and the English load line still does while skills migrate.
  `reference uses` reports each load's `source` (`declared` or `detected`). The new `skill check` script check SHP-20
  flags a load the lists leave out, a declared name the text never mentions, and names listed in bullets under a
  "Load these with the `reference` skill" lead-in. The library exports `declaredLoads`, `detectedLoads`, and `knownBy`.
- 6b80897: `skill test` grades `judge` checks on the harness the runs drive, with its mid-tier model, when no `--judge` is
  named, so an unattended run no longer reports those criteria as not tested. Claude Code judges with `sonnet` through
  the Agent SDK; Codex judges through its own CLI on its default model, since its tiers are not known, and the test
  warns `harness-default-judge`. `--judge` still names another judge, and now takes a tier (`small`, `mid`, `top`) as
  well as a model ID. `--no-judge` runs without a judge and reports those criteria as not tested. The result records
  the judge as `judge` (`default` when the harness picked it), and the text report and `skill report` name it.
- 13b61d8: Examine whether a plugin's dependencies are ready. `cyber-agentkit dependency doctor [--plugin <root>] [--harness <id>]`
  reports each declared dependency's state on the running harness, every problem with its own code
  (`dependency-missing`, `dependency-disabled`, `dependency-unknown`, `manifest-unparsable`), and the steps to run. It
  exits 0 whenever it answers, 1 with `harness-not-detected` when no single harness is detected and none is given, and
  2 when called wrongly. It changes nothing. The new `dependency` skill runs it as `/dependency doctor`.
  
  `checkPluginDependencies()` returns `problems`, each with its code, and takes `declaringMarketplace`. A dependency
  named without a marketplace now matches only in the declaring plugin's marketplace: the one passed in, else the one
  the plugin root is installed from, else it is `unknown`. A same-named plugin from another marketplace no longer
  satisfies it. Only a missing, disabled, or unknown dependency gets steps, in a fixed order: on Claude Code a bare name
  installs as `<name>@<declaring marketplace>` and the reload step comes only after an install or enable step; on every
  other harness the first step says nothing is installed for you, and there is no reload step. A manifest that cannot
  be parsed is reported even when a later source lists the dependencies.
- 1d9eb25: Cover the descriptions of dependency plugins' skills in a skill's trigger scope. When a skill's plugin declares
  `dependencies`, `skill test`, `skill carry`, `skill migrate`, and the stale-case check now hash the description of every
  skill in those plugins, and the ones they need in turn, beside the skill's own. A dependency that rewords a description
  makes the trigger cases stale, so they run again and show whether the right skill still loads.
- 1eec306: `skill doctor` now checks the harness running now, and says so and reads only the harness-neutral files when none is detected. `--all-harnesses` checks every harness detected on this machine, with one report per harness. When Codex is checked, doctor reads the skill's `agents/openai.yaml` and warns where Codex would ignore the file or an icon. The JSON report is now `{ status, running, harnesses: [{ harness, source, status, skills }] }`.
  
  New library functions: `installedHarnesses()` finds the harnesses whose verified command is on `PATH`, and `presentHarnesses()` returns the running harness, or with `all: true` every harness detected here. `referenceLayers()` takes a `harnesses` option in place of the detected ones.
- f5e465c: `skill test` with no `--case` now runs only the stale cases: a case with no expected entry, or whose own definition,
  or an input of its scope, changed since its entry was recorded. `--all` runs every case. The estimate and the test
  budget count only the runs selected, and the report names, for each scope, the input that changed.
  
  A skill's evals can be grouped in scopes. An eval folder `evals/<name>/evals.yaml` beside the instructions file
  `references/<name>.md` holds that part's outcome cases, with paths relative to the folder; trigger cases, shared
  settings, and rubrics stay in `evals/evals.yaml`. A scope's inputs are derived from the files the skill has: its
  instructions file and everything that file links or names, in turn; its eval folder; and the sections of `SKILL.md`
  every part reads, where a router table row belongs to the scope of the file it links. The trigger scope's inputs are
  the description and the descriptions of the plugin's other skills. A named reference counts by the content a run
  resolves. Whitespace and line wrapping are not changes, and a change to the built scripts, the harness, or the
  Verification implementation is reported without selecting a case. `skill carry --scope` takes any scope. An expected
  entry recorded before this release has other hashes, so the first test after it runs every case once.
- a089aa0: A skill whose evals are grouped in scopes keeps each scope's expected result in its eval folder:
  `evals/<name>/expected.json` holds the entries of that part's cases, and `evals/expected.json` holds the trigger and
  root entries, the settings of the last write, and the attested passes. Each scope keeps its own past accepted results
  in its `accepted/` folder, and an accept moves only the file of a scope whose entry it replaces. `skill test`,
  `skill accept`, `skill carry`, and `skill report` read every scope's file as one. The single-file form, one
  `evals/expected.json` for every case, is still read, and is split on the next write.
- 2577140: The `skill` skill's flows apply eval scopes.
  
  - `skill check` fails an eval folder named for no instructions file (SHP-21), reads every eval folder's cases for the
    Verification checks, warns on each stale case with its scope and the input that changed or that it has no entry
    (VER-18), and lists each expected entry carried forward without a run (VER-19).
  - `skill case add --scope <part>` adds an outcome case to that part's eval folder; `skill case remove` and
    `skill fails` find a case in whichever eval file lists it.
  - `create` gives each part that runs on its own an instructions file and an eval folder, and every case an ID.
    `update` puts a new case in the scope it changes, proposes moving shared text that concerns only some parts, tests
    only the stale cases, and reports which scopes ran and why. `enhance` reviews how a skill is split, and `fix` tests
    the failing cases and the cases its repair made stale.
- 9461a93: Researched installed signals for the Cursor IDE and Copilot in VS Code, which have no headless command. Every candidate (a `cursor` or `code` command, app, user-data, and extension folders) was checked against vendor sources and rejected, so `installedHarnesses()` still reports neither. The harness detection page now states what `running`, `environment`, and `installed` mean and which harnesses cannot be found installed.
- 361841c: `skill migrate <folder>` moves a skill's evals from one list into scopes without a run. It reports a plan and writes
  it only with `--write`. Each trigger case with no `id` gets one made from its prompt, which `--id <from>=<id>`
  changes. Each outcome case of `evals/evals.yaml` whose ID names an instructions file (`<name>` or `<name>-...` for
  `references/<name>.md`) moves into `evals/<name>/evals.yaml`, with its comments and the files folder and setup script
  only it names. The cases that name none stay at the root. The expected result splits into one per scope, with each
  case's known-failure marks. An old trigger entry is matched by its prompt and an old outcome entry by its ID. Each one
  matched is carried to the new inputs and marked `carried by migration`, keeping the date it was recorded. A case whose
  old entry no longer matches gets none, and an entry that was already behind its inputs stays stale, so the next
  `skill test` runs only those. The old expected result is kept in `evals/accepted/`. A skill not migrated keeps working
  as one root scope.
- eda75e0: `skill test` holds each run to a cost cap based on its case's own recorded cost, twice its dearest run and never below $0.50, and a case can set its own `costCap` in the eval set. A run stopped at the cap says so and records the cost it reached. `skill test --estimate` now sums each case's recorded cost, and a test counts as within its budget only when both its cost and its run count fit.
- 176ccce: `skill test` keeps a skill's expected result as one entry per case, keyed by its ID, in `evals/expected.json`. Each
  entry records the case's result per criterion, the model, when it was recorded, and the hashes of its own definition and
  its scope's inputs. An accept, `skill accept` or `skill test --accept`, now takes a run of some cases (`--case`) or one
  the usage limit stopped, and writes only the entries of the cases that run finished; every other entry stays as it was,
  and a case the evals no longer hold loses its entry. A case with no entry whose runs pass gets one without an accept. A
  criterion's expected result is computed from the entries of the cases that test it, and `skill report` gives the oldest
  date when they differ. The new `skill carry` carries entries forward to the current inputs with a reason, without a run;
  a carried entry is shown as carried, never as a pass from a run. A version 1 `expected.json` is still read as it is, and
  is written in the new form on the next accept.
  
  In the `skill test` JSON report, `savedAsExpected: true` is replaced by `expectedWritten`, which names the cases written
  and whether by an accept or by a first pass; `notSavedAsExpected` lists each case left without an entry with why, and
  `expectedHeld` lists the cases held back for sandbox failures.
- 43e83bc: Add the `reference` skill's Doctor mode, `/reference doctor <system>.capabilities`. It runs the capability
  reference's Detect, showing each command first and running only those that read, and reports the version and tier
  found, each feature whose `Since:` or `Until:` line or support mark disagrees with it, and the Verified entry that
  covers it, or that none does. It changes no file, its report is written to be sent to the author as is, and a name
  that is not a capability reference is an error before anything runs.
  
  The load procedure now tells a consuming skill what to do when a step fails while following a blueprint: name the
  blueprint and its capability reference, and offer the doctor, a report to the author at the plugin's repository, and,
  as a stopgap, a patch of the capability reference for this repository.
- 946c012: A trigger case in a skill's `evals/evals.yaml` can now carry an `id`, as an outcome case does. The expected result, the history, `skill test --case`, `skill fails`, and the list of changed cases all name it by that ID, so adding or moving a trigger case no longer renames the ones after it. A trigger case with no `id` keeps its positional `trigger-<n>` and still works; the new VER-17 check warns on it. Every case ID must be unique in the skill, and no `id` may take the `trigger-<n>` form. `skill case add --expect fire|skip` adds a trigger case with its ID.

### Patch Changes

- 055320b: Bring the passing sample skill of the `skill` skill's evals up to date with the trigger-id and stale-case checks, so its `check-passing` case passes again.
- 444ff40: The `reference` skill's Doctor mode now says a Verified entry covers only the version or tier it names. A found
  version that no entry names is reported as unverified, with the entries that do exist, even when an older version is
  verified, so `2.30: run` no longer reads as covering 2.53.
- ec84e3a: `skill fix` now rewrites a vague `## Done when` criterion into a checkable one instead of leaving it for the author, and drops the files the body already names from a description that explains how the skill works. This makes the `fix-flawed` result stable.
- e4472aa: Make an edit to one command's instructions stale only the cases that read it. A skill's root eval scope no longer
  reads the router rows of `SKILL.md`, nor the instructions files they link, so `skill test` re-runs the root cases only
  when the shared text of `SKILL.md` or a file the shared text reaches changes.
- 0942cae: Declare the `skill` skill's aspects as reference interfaces, including research and security, so `reference uses` reports them and its docs page lists them with their implementations.
- 3bad5ae: The `skill` skill's own evals are grouped in scopes, one eval folder per instructions file, and its trigger cases
  have IDs. Its expected result is current: the cases it lacked an entry for have one from a run.
- 6175d79: `/skill` now takes a trigger near miss only when the skill's own description rules it out. A near miss that is rejected only when another skill is installed to take it cannot be tested, since a test loads a fixed set of skills; VER-6 checks for it, and its fix drops such a case or asks the author whether to mark it known to fail.
- fcf36cb: When `skill test` stops with `error: sandbox:`, the `skill` skill now ends its reply by asking which way to go, with
  lettered options, after offering the folder-only sandbox.
- 902745c: `reference uses` no longer reports a word in a dependency skill's README as a reference name. It reads only each skill's own instruction files, so the result is the same with or without dependencies installed.
- 68d6d08: `/skill` and its VER-6 check now count a skill from the same plugin as installed: a trigger near miss that such a skill takes is valid, since it is always installed beside the skill and the test loads it. Only a near miss taken by a skill from outside the plugin is ruled out.

## 2.12.0

### Minor Changes

- c785047: `reference advise <paths...>` and `reference uses <paths...>` split what `reference audit` did, and work on any text an agent reads: a skill folder, an `AGENTS.md`, an agent definition, or a command file. `advise` reports what the text hard-codes that could move into references; it now reads every line, front matter included. `uses` lists the references the text loads, the files that load each, whether a bundled default ships beside it, and which tier answers it. `reference defaults` takes a folder and reports it as `folder`, and no `reference` command looks a skill up by name any more: `skill where <name>` finds a skill's folder. `reference audit` is deprecated: it takes paths, runs both commands, prints a notice naming them, and is removed in the next minor release. The library exports `adviseReferences`, `referenceUses`, `loadsIn`, `leadsIn`, and `findSkill`.
- 3e9c564: `skill check` reads a router skill's per-command criteria: CRI-1, CRI-2, VER-3, and the other checks that map rubric IDs to criteria now read the `## Done when` of each `references/` file `SKILL.md` links, as well as `SKILL.md`'s own. A duplicate `C<n>` across files fails CRI-2 and names both files. `skill attest` and `skill report` read the same criteria.
- f08ed93: `skill doctor [skills...]` examines whether each skill's references work as installed and configured here. It reads the load lines of what the skill actually loads, outside fenced examples: its `SKILL.md` and every file it links or names, and every file those link, wherever each sits. A file read from outside `references/` and `assets/` is passed on as a note pointing to `skill check`, never a failure; a harness's own file under `agents/` is not read until research verifies which harness reads it. It checks each name as `reference check` composes it through the tiers with the skill's own default joined, and, for an interface whose implementations the skill loads, checks the interface and each implementation. Per reference it reports the tiers that answer it, the file on top, and each failure or warning with what to do, such as `reference customize` or `reference migrate`. It changes nothing, and exits 1 only when a reference fails. Given no skill, it examines every skill the detected harnesses load here. `ReferenceLayers.skills.loaded` lists those skills, whether or not they hold a default.

## 2.11.1

### Patch Changes

- 0a070a7: `reference defaults` and the skill audit now read a load line whose reference name contains a dot, such as `project-tracker.levels`. A dotted name no longer goes unread, so its bundled `<name>.default.md` is no longer reported as an orphan, and an interface with a dotted id gets its copy.

## 2.11.0

### Minor Changes

- 75e9528: `skill attest <folder> <C3 | case id> <url> [--note …] [--by …]` records that a criterion or case passed in the
  skill's real use, where the link shows it, instead of in a run. It goes in the `attested` list of
  `evals/expected.json` with `source: "attested"`, the link, the time, and a fingerprint of `SKILL.md` and
  `references/`. Any run result in the file stays, and an accepted run keeps the list. `skill test` and `skill report`
  show it as "attested (link)", never as a pass rate, and mark it "attested, stale: skill changed since" once the skill
  changed. A run's result still decides `changed` and `moved`, and a failing run is never hidden by an attested pass. A
  `not-tested` entry with a current attestation counts as passed when `skill test` decides whether to save its first
  result as expected. `skill check` counts an attested criterion as covered for VER-3 and VER-13, and the new warning
  VER-15 reports a criterion attested with no rubric, a stale attestation, and one that names no criterion. The `skill`
  skill gains an `attest` command.
- 9c8ff57: Mark an eval case or criterion as known to fail, as `it.fails` marks a test. A trigger case's `fails` in
  `evals/evals.yaml` is the reason; an outcome case's is a mapping of the criteria known to fail, each to its reason. A
  mark needs a reason, and an outcome case marks only criteria it tests. `skill test` judges a mark at the same threshold
  as a pass: below it, the case or criterion is reported as `known failure (<reason>)`, apart from passes and failures,
  and exits 0; at or above it, `fixed? remove the mark` names the command that clears it, and the test exits 1. A result
  with a known failure is never saved as the first expected result. The new `skill fails <folder>` lists every mark, and
  `skill fails <folder> <case> [<criterion>] --reason "…"` or `--clear` adds, replaces, or clears one, keeping the file's
  comments and layout; a trigger case is `trigger-<n>`. `skill check` fails VER-1 on a mark with no reason or an unknown
  criterion, and the new warning VER-16 lists every mark. `skill report` and the generated docs page show `known failure
  (<reason>)`, never as a pass rate, with a `### Known failures` section. The `skill` skill gains a `fails` command: only
  the author marks a known failure, with a reason.
- dd538fc: `skill` has a new `update [skill] [change]` command for work that edits an existing skill, such as an issue or a bug. It
  makes the change, adds cases for the behavior it adds, runs `check` and `test`, and ends its report with both results
  (or the `Test budget:` line and why `test` did not run). It runs at `apply` by default, set in `skill-design.autonomy`
  under `## update`.
  
  `fix` now also runs `check` in full after its repairs, runs `test` when within the budget, and ends its report with both
  results.

### Patch Changes

- ce7eac0: The `skill`, `instruction`, and `prose-update` skills run the CLI through a small forwarding script,
  `scripts/cyber-agentkit.mjs`, in place of a 599 KB compiled copy. In a checkout it runs the checkout's
  CLI, so testing a skill exercises your change; elsewhere it runs the release that matches the plugin.
  The skills call it as `node <skill folder>/scripts/cyber-agentkit.mjs <command> ...` and no longer
  carry a `pnpm exec` or `npx` fallback.
  
  `bin/cyber-agentkit.mjs` now imports `dist/cli.js` by a literal relative path. The forwarder uses that
  path to see that a git-sourced install has no build output, and runs the published release instead.
- 4057943: The `skill` description now leads with the rule to load it before editing any file of a skill, or a reference a skill
  loads, during any work, so agents load it without being asked.
- fdc3cb4: The `skill` skill no longer carries criterion C22 ("each description passes TRG-10"), which restated a rule the Trigger
  aspect already checks. Its rubric and case links are removed; the other criterion IDs keep their numbers.
- 676759a: The `skill` skill's main instructions are back under the 5,000-token limit its own `skill check` enforces (SHP-1): the Fix steps for the Shape and Trigger aspects now live in the `fix` command's instructions, and the Intent draft step in `create`'s.
  
  `skill check` gets a decision aid for SHP-3: a step that filters, sorts, groups, counts, or formats data by fixed rules fails it, however short, unless it runs a script.
- ce6cd00: `skill` now asks which model should judge when an eval criterion can only be decided by a `judge` check, instead of
  leaving it untested. When drafting evals it prefers a `regex` or `contains` check, and `skill test` lists the
  judge-only criteria before a run, offers `--judge <model>`, and no longer grades a not-tested criterion by reading
  the replies itself.
- b8409eb: `skill test` saves a first result as `evals/expected.json` only when it has at least one trigger case or criterion and
  every one passed. A result with `not-run` or `not-tested` entries is no longer saved; the report carries
  `notSavedAsExpected` with the reason. A test in which no run finished now exits non-zero.
- 11543d0: `skill test` exits 0 when the only gaps are planned skips, such as a case with an outside effect, a `not-tested`
  criterion, or an attested pass, and exits 1 on a harness failure: a run that started and errored, a sandbox failure even when the other runs pass
  (the result is still held for `skill accept`), or no run finished though the plan ran some case. Each `notRun` entry now carries `kind`, `skipped` or `failed`, and the text report
  starts each line with `skipped:` or `failed to run:`. A result saved before `kind` was recorded reads an entry that
  names a run as a failure.

## 2.10.0

### Minor Changes

- 1e8c822: A reference's `extends` step can now name another reference as `<plugin>/<reference>`, and YAML and JSON references
  merge key by key. A file in the managed, repo, or user tier picks the reference; a plugin's own `extends` cannot, and is
  skipped with a warning. A data file that writes `extends` merges over what its steps bring: mappings merge, an array
  replaces the lower one, and `null` removes a key. TOML and plain text still answer whole, and `check` warns. A cycle
  in a written `extends` is now reported, like one among plugins. `customize` writes only the keys you change plus the
  `extends` line, and `check` fails on a named reference that is missing, a cycle, or data that does not parse. A
  generated document's sources record the reference a step named. A `<plugin>/<name>` entry in a version 1 `overrides`
  is no longer read as the plugin: `reference migrate` leaves it to you, with a warning. The reference format is now
  2.1, because an older reader treats an `extends` list holding a slash step as not written.
  
  `skill test`'s sandbox takes its `extends` from the reference system. Put `extends:
  [cyber-agentkit/skill-design.test.sandbox.<template>]` in `skill-design.test.sandbox.meta.md` beside a YAML file of
  only the settings you change. The `extends` key inside the YAML still works, with a warning to move it.
- c8a2d0b: `skill test`, `skill case try`, and `instruction compare` take their sandbox settings from the new YAML reference
  `skill-design.test.sandbox`. The plugin ships two templates for it to extend. `skill-design.test.sandbox.claude-code`,
  the default, is the sandbox they used before. `skill-design.test.sandbox.folder-only` is for a machine that cannot run
  a sandbox: it runs shell commands, setup scripts, and `script` checks with no sandbox, on both backends, and the file
  tools still reach only the run's folder. A managed, repo, or user file picks a template with
  `extends: skill-design.test.sandbox.<template>` and may change any setting on top of it. `skill test --sandbox
  <template>` picks one for a single run. An unknown key or a bad value stops the test before any run. A result records
  which sandbox did not run, and lists in `wroteOutside` each path outside the run's folders that a shell command
  changed.
- cae9530: The default Verification reference now says plainly that an eval is the model run and that every check, deterministic
  or `judge`, grades it, so a run varies whichever check grades it. It also says when a behavior gets an ordinary test
  in the project's own suite instead of an eval: a program that does the same thing every time, such as a bundled
  script. `skill check` has two new warnings. VER-13 names each `## Done when` criterion that no outcome case lists in
  its `criteria`, before any paid `test` run. VER-14, a check you read, flags a `judge` on a criterion that a `script`
  or `regex` would decide.

### Patch Changes

- d975c2d: `skill test` no longer hangs on a skill whose plugin declares dependencies. Each dependency copy now gets its sandbox
  mount points once, and the step that makes them no longer walks into the folders it made, so the copies stop growing
  about eightfold with every run.

## 2.9.0

### Minor Changes

- a75a060: `skill check` adds VER-12, a warning for an outcome case whose setup script writes under `.git/hooks` or to the
  repository's git config (`git config` without `--global`, or a write to `.git/config`). Both are read-only in a
  `skill test` run, so such a setup fails before the model starts. The warning names the case, the script, and the line,
  and points at the tracked `hooks/` folder with `git config --global core.hooksPath "$PWD/hooks"`.

## 2.8.0

### Minor Changes

- 6c8e615: `skill case add --from <case>` starts a new case from another case's setup: its setup script is a copy of that
  case's, ready to edit, and it shares that case's files folder unless `--files` is given.
- e410c98: `skill case add` now writes the new case into `evals/evals.yaml` where it goes, and `skill case remove` cuts only
  the removed case, so every other entry keeps its formatting: folded `script:` checks stay folded and `[C4]` stays
  `[C4]`. `skill case add` also takes `--criteria C1,C2` and `--check <ID>=<script>` (repeatable), so a case's
  criteria and `script` checks no longer go in by hand.
- 454908a: `skill case try <folder> <case>` runs one outcome case's setup script alone, as `skill test` runs it, in the same
  script sandbox and empty home, with no model call. It prints the run folder's `git status --porcelain` and what the
  setup printed, and keeps the run's folder and home under the skill's results path, so a setup can be checked
  without a paid run and nothing needs deleting.

### Patch Changes

- b0cd01d: The setup script `skill case add --setup` scaffolds, and the `skill-design.aspects.verification` reference, now say
  that a run's `.git/hooks` and `.git/config` are read-only and how to install a git hook anyway: a tracked `hooks/`
  folder and `git config --global core.hooksPath "$PWD/hooks"` in the run's own empty home.
- adffe74: `skill test` makes each path the shell sandbox mounts over ahead in every dependency copy, as it does in the plugin copy, so a dependency without `.mcp.json` no longer breaks every shell command of a run. A run that still hits bwrap's `Can't find source path` error is reported as a sandbox failure, counted toward no pass rate, instead of a failed run.

## 2.7.0

### Minor Changes

- fa7b6bc: `reference defaults <skill>` writes a skill's bundled default copies: each plugin reference the skill loads, copied to `references/<name>.default.md` with `default` taken out of `extends`, and each interface document, copied to `references/<id>.interface.default.md`. With `--check`, it writes nothing and fails when a copy is missing, stale, misnamed, or no longer named by the skill. Orphan copies are reported and never deleted.
- 14f64d2: `skill accept` and `skill test --accept` now keep the expected result they replace in the skill's `evals/accepted/`, the 3 newest, so accepted runs can be compared. Each case in a result counts the runs that went right, and `skill test`'s report names under `moved` the cases whose pass rate changed across the kept accepted results and this run. An existing `evals/expected.json` keeps working as the newest entry, with no migration step.
- e605c31: `/skill create` researches a skill's job before its Intent is final, through a new open aspect,
  `skill-design.aspects.research`. The default delegates to `research-workbench:deep-research`, sizes the research to
  the skill (full, a quick prior-art search, or a recorded skip), and stops to ask whether to adopt an existing skill
  that already does the job. `check` reports its checks RES-1 to RES-3; a skill written before this step passes RES-1
  by recording `Skipped: written before the research step` under `## Research` in its README.
- 572ec03: `skill report <folder>` prints a skill's accepted eval results for its docs, as Markdown ready to paste into a docs
  page or README, or as JSON with `--format json`: the summary and cost, the gap over the no-skill baseline, the trigger
  cases, each criterion with the skill and without, the outcome cases, runs the sandbox broke, and the trend over the
  kept accepted results. It says so plainly when the skill has no accepted result.
  
  `/skill report` runs it and puts the output where the author asks, instead of writing the tables by hand.
- e4e3f3c: `skill test --estimate` reads the test budget from `skill-design.autonomy` itself, unless `--budget-cost` or
  `--budget-runs` gives one, and prints a `line` field, such as `Test budget: over (24 runs, $4.32; budget $0.01 or 1
  runs)`, that says when no budget is configured. `/skill` reports that line as printed. A `skill test` run is now held
  to its $0.50 cost cap by the provider, from the run's transcript, instead of through the Agent SDK, which showed the
  budget to the model. A new warning check, TRG-10, asks that a description open with a first sentence of at most 100
  characters that says what the skill does, since a slash-command menu shows only its start.
- 04850ec: `skill test` runs a case's setup script before the model starts. An outcome case in `evals.yaml` may name `setup`, a
  script relative to `evals/`; each run, with and without the skill and on both backends, runs it in its folder after the
  case's files are committed, so the prompt holds only the request. A failing setup script reports the run as not run,
  with the script's output, and counts toward no pass rate.
  
  Setup scripts and `script` checks now run contained in Anthropic's sandbox runtime: they write only to the run's
  folders and reach no network. When that sandbox cannot start (on Linux and WSL it needs bubblewrap, socat, and
  ripgrep), the test
  stops with `error: sandbox:`. For a skill outside the repository, `skill test` lists its scripts and runs none without
  `--trust-scripts`.
  
  `skill case add <skill> <case> --prompt <request> [--setup]` scaffolds a case's entry, files folder, and setup script,
  and `skill case remove <skill> <case>` deletes only that case's entry and files. Both refuse a path outside the skill's
  `evals/` folder. The Verification aspect documents both, and its new VER-9 flags a prompt that tells the model to run a
  setup script.
- 7b2cc8b: `skill test` runs each case on the harness's mid-tier model (`sonnet` on Claude Code) unless `--model` names a tier
  (`small`, `mid`, `top`) or a model ID, so a full test no longer spends the most capable model on every case. A case in
  `evals.yaml` can set its own `model:`, a tier or an ID, which wins over `--model`; the judge keeps `--judge`. The result
  records the model the cases ran on and each case's own, `skill test` and `skill report` print them, and a comparison
  with a result taken on another model warns which cases changed model. Codex has no known tiers, so its runs keep their
  default and the test warns. Headless definitions gain `modelTiers`.
- e605c31: `skill test` now loads the plugins a skill's plugin declares in `dependencies`, and theirs, in both arms. Claude Code
  does not start a plugin whose dependency is missing, so before this every run of such a plugin loaded no skill and
  was still scored. Each dependency comes from a folder passed with the new `--plugin <folder>` option, else from Claude
  Code's installed plugins. The test stops before any run with `error: dependency-missing:` when a dependency is found
  in neither, and with `error: plugin-load:` when Claude Code reports that a plugin a run loads does not load.
  `--backend plugin-eval` cannot load a second plugin, so it stops with `error: dependency-unsupported:` for a plugin
  that declares dependencies.
- 4094c64: `skill test` now reports a run whose shell the test sandbox broke (`bwrap: Can't create file at …: Read-only file system`) as a **sandbox failure**, not as a skill failure. Such a run counts toward no pass rate, the result lists it under `sandboxFailures` and counts it per case as `sandboxFailed`, and the report warns of it first. A result with sandbox failures is not saved as the expected result, by the first passing run or by `--accept`, until the author runs `skill accept` on it. The errors recognized live in one list, so more can be added. Results saved before this change read as before.
- 3509ab6: `skill test` reports a run that hits the account's usage limit as `limit reached`, not as not run. Once one does, no
  new run starts. The runs the limit left count toward no pass rate, and a case with none of its runs finished reads as
  not run. The result is marked incomplete: it is never saved as the expected result, and `skill accept` refuses it. The
  report and the progress lines say the limit was reached, when it resets, and which runs are left. After the reset,
  `skill test --resume` runs only those runs, with the options the stopped run had, and merges them into one result.
- 3645194: The default Verification aspect of `/skill` says that an eval check tests what the outcome left behind: files changed
  or unchanged, a report present, options listed, or a skill called. It never tests one exact phrasing or a punctuation
  mark. A check that reads the reply's wording accepts the ways of saying the same thing, and a `not-` check matches only
  what the criterion rules out. VER-10 (read) asks this of every check. VER-11 (script, warning) flags a `contains`,
  `not-contains`, `regex`, or `not-regex` check that is a punctuation mark alone, such as `regex: "\\?"`.

### Patch Changes

- e605c31: `prose-update classify` no longer reports `tied-base` when one retired wording contains another. Among wordings that
  share the most sentences with the found text, the base is the one with the fewest sentences the found text lacks, so a
  section that still holds an older wording updates from it. `tied-base` remains for wordings still equal after that.
- df8f8bf: A skill's default of an interface document no longer answers ahead of the plugin's copy or a repository or user copy. It answers only when nothing else holds the interface, and is traced as not used otherwise.
- e605c31: The `reference`, `skillify`, `asset`, `instruction`, and `prose-update` skills record `## Research` in their README
  as `Skipped: written before the research step`, so `/skill check` passes RES-1 on them.
- e269ae7: The `asset`, `instruction`, `prose-update`, `reference`, and `skillify` skills' descriptions now open with a sentence of
  at most 100 characters that says what the skill does, so a harness's slash-command menu, which shows only the start of
  a description, names the job. Every skill the package ships now passes TRG-10.
- d1f39a8: The `skill` skill opens every `create`, `fix`, and `enhance` reply with its autonomy line, even when the run stops
  before any change, and takes the test budget from `skill-design.autonomy` as loaded instead of assuming one. Its ways to
  trim a skill over its length limit move to `fix`'s steps.
- 4d4a8dc: The `skill` skill's eval case `work-adds-skill` now asks for an on-call handoff skill that no sample skill covers, so it tests C12 without the research step rightly stopping to ask about adopting `release-notes`. Its C12 checks now also require the README's Research section and a report of `check`'s result, so a run without the skill no longer passes them.
- 2310db2: The `skill` skill's criterion C7 now says `fix` names each failure by its ID or in words, matching what its eval check accepts, so `/skill check` no longer warns on VER-7 for C7.
- cfba484: The `skill` skill's `check` decides every `read` check it lists, one ID at a time, and `fix` decides them all before
  its first repair, so a fault such as SHP-3 is no longer missed without a word. `fix` also writes its autonomy line
  again at the top of the reply that ends the run, even when an earlier message already stated it.
- 57f39be: `/skill` now also tells the agent never to `cd` into its plugin's folders, such as the plugin's `references/`, not just
  the skill's own folder: either may be read-only, and a shell left there fails every later command.
- 97b823a: `skill test`: a setup script or `script` check no longer sees the sandbox's `/dev/null` placeholders for `.bashrc`,
  `.mcp.json`, `.vscode` and the like as new files, so a "nothing changed" `git status` check passes for a run that
  wrote nothing. The sandbox now starts in an empty folder of its own, and still refuses writes to the run
  repository's `.git/config` and `.git/hooks`.
- 7d93887: `skill check` flags a skill that reads a reference's bundled default directly instead of loading it with the `reference` skill (SHP-19). The default is the fallback only for when that command cannot run, so the user and plugin override tiers still apply.
- e605c31: `/skill fix` gives SHP-1 (the `SKILL.md` body is too long) ways to trim instead of "shorten it": drop dead text, move
  a section one command reads to a reference, tighten the prose, or move checkable detail to a script. It estimates
  what each saves before changing anything, offers them at `ask`, and at `apply-safe` and `apply` keeps each only when
  `test` is no worse. The `skill` skill's own `SKILL.md` now passes SHP-1.
- 09e02aa: The `skill` skill's eval checks for C14 and C15 now pass a stop that ends with lettered options as well as one that ends with a question, and C19 accepts more ways of saying the sandbox failures were not counted and the result was not saved, such as "weren't counted", "hasn't been accepted", and "on hold". A run that did not stop, or that wrote the change, still fails.
- a8dc06b: The `skill` skill's eval checks for a stop (C14, C15, C17, and C18) accept lettered options in any markup, such as `**A:**`, `**A**:`, `**A.**`, or `A)`, as well as a question.
- 678ef67: A `skill test` run whose shell changes into its plugin copy keeps running shell commands. Before, Claude Code's
  sandbox failed every later command with `bwrap: Can't create file at …: Read-only file system`, unless
  `CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR` reset the folder first. Each copy now holds ahead every path the sandbox
  mounts over, and keeps its git folder outside itself.
- 847e227: `skill test`: a `cd` into the copied plugin folder no longer breaks every later shell command of a Claude Code run. Each command now starts back in the run's folder (`CLAUDE_BASH_MAINTAIN_PROJECT_WORKING_DIR`), so the sandbox no longer fails with `bwrap: Can't create file at …/.claude/launch.json: Read-only file system`.
- 4dd215a: The `skill` skill's test reference no longer prints the sandbox fault's exact text, so a run that reads it during
  `skill test` is no longer taken for a sandbox failure.
- 8961d5e: The `skill` skill, reporting a `test` result with sandbox failures, now says those runs count toward no pass rate,
  names `skill accept` as how to save a result held back from being the expected one, and offers no `fix` for them
  (C19). An eval case checks it against a saved report.

## 2.6.1

### Patch Changes

- a97c645: The `skill` skill now loads for a skill that ships inside a plugin or npm package, for a skill that
  teaches agents a library or convention, and for "add a skill". Its description also says to take it
  over `aced:define-skill` and `aced:improve-skill` for general skill authoring and review (#216).

## 2.6.0

### Minor Changes

- 265b3ef: `/skill` with a description of a skill and no command now runs `create`. `create` no longer stops at each aspect:
  its default autonomy is `apply`, so it writes each aspect, builds the skill, runs `check` (deciding every read check
  and repairing what fails), and then asks before `test`'s runs start. A team that wants each draft approved sets
  `create` back to `ask` with `/skill customize`. A bare `/skill` still shows `help`.
- 31e0c47: `/skill` derives each run's autonomy level from the situation, as SDD's leash does. `create`, `fix`, and `enhance`
  state the level and its reason before the first change. With no author present, as in a session dispatched to
  implement an issue, they do the work at `apply` and report each decision they made; a decision that is the author's
  alone, such as changing a skill's Intent, still stops the run. The `skill-design.autonomy` default now says `derive`
  for each command.
- bba1a2f: `/skill` behaves the same in every run, whoever is or is not watching: it no longer guesses whether an author is present. The leash in `skill-design.autonomy` decides where a run stops: each command's level (`apply` for `create`, `apply-safe` for `fix`, `ask` for `enhance` by default) and a new test budget, `$10 or 60 runs` by default. `skill test --estimate` prices a test from its last saved result, or at $0.18 a run with none, and a test within the budget runs without asking. A test over the budget, or a decision only the author can make, stops the run the same way every time: the work so far is kept and reported, and the reply ends with the question and its options.

### Patch Changes

- 514fbc8: The `skill` skill now also loads before other work writes a file in a skill's folder, such as implementing an issue
  that adds or changes a skill, even when the request never mentions skills. The work counts as the approval: the skill
  writes the new skill or the change without asking about each aspect, adds an eval case for what the work adds, then
  runs `check` and `test` and fixes what they find before the work is reported done.

## 2.5.0

### Minor Changes

- f894b97: Add the `instruction` skill and the `cyber-agentkit instruction compare` command. It compares two wordings of an always-loaded instruction, given as a file or as `<file>#<heading>` for one section. It runs the same outcome cases with each wording loaded as the harness's project instruction file (`CLAUDE.md` on Claude Code, `AGENTS.md` on Codex), then reports each criterion's pass rate for each wording and which wording wins. The result is saved the way `skill test` saves its own. `--plan` states the run count without starting, and the skill drafts cases for approval when none exist.
- 12f1272: `/skill check` adds TRG-9, a warning-level script check: a skill whose body documents the arguments it takes (a
  command table whose commands take arguments, an `Arguments:` line or heading, or `$ARGUMENTS`) declares an
  `argument-hint` in its front matter, so the harness shows the user what to type. The `skill` skill now carries one.

## 2.4.0

### Minor Changes

- 31a5150: `skill check` recognizes a name-only skill, one another skill loads by name and no user request should match, by its description: `By name only`, or a `Partial Skill:` lead. For such a skill it checks that the description takes that form with no trigger phrase (TRG-5, a critical script check) and carries no operational detail or trigger language (TRG-6, a read check and a warning), skips TRG-1 and TRG-4, and asks VER-2 for `skip` trigger cases only. A check that does not apply is reported with the new `skipped` status, counted in the report's `skipped` total, and an aspect whose checks all pass or are skipped passes.
- 0a837c4: `/skill check` now checks a skill's folder layout and links by script. SHP-2 also finds a plain-text path under the skill's own folders that names no file (`scripts/missing.sh`) and an `#anchor` link that matches no heading. New Shape checks: SHP-7, `SKILL.md` sits in its own folder directly under a `skills` root; SHP-8, a skill that ships to others points to no file outside its folder; SHP-9, `skill.json`, when present, is valid; SHP-10, the skill folder holds only the standard folders, and `agents/` holds YAML only; SHP-11, static resources are in `assets/` and the root holds no extra Markdown. SHP-7 to SHP-9 are critical; SHP-10 and SHP-11 are warnings.
- e7f1b28: `skill check` decides four more checks from the files alone, each a warning. TRG-7 fails a description under 12 words or one that uses a phrase that fits any skill, such as "helps with" or "various tasks"; a name-only skill skips it. SHP-12 fails a body with no numbered steps and no `##` sections. SHP-13 fails a skill that bundles scripts and tells the agent to parse a script's output. SHP-14 fails a script that prompts the user with no `--yes` flag documented in the skill's Markdown.
- a0ec239: `skill check` with no folder checks every skill in the repository and gives one summary and one exit code. It finds
  each skill under `skills` and `.agents/skills`, or under each `--dir` given instead, where a `--dir` may be a glob
  such as `plugins/*/skills` or `**/skills`. A skill reached twice, such as through a symlink, is checked once. The
  exit follows `--fail-on` over every check of every skill, and finding no skill exits 1 with `no-skills`.
- 5671cbf: `/skill check`'s default Security aspect now scans for what a separate skill audit looked for. Six new script
  checks fail a skill that carries invisible Unicode (SEC-7, reported with file, line, column, and code point), a
  command that destroys data broadly such as `rm -rf ~` or `mkfs` (SEC-8), a prompt-injection phrase or chat-template
  delimiter in its own text (SEC-9), a read of a credential location such as `~/.ssh` or a keychain (SEC-10), data sent
  to a hardcoded URL or an endpoint that collects it (SEC-11), or `--no-verify`, a forced git command, or `sudo` with no
  reason given (SEC-12, a warning). `check` now tells the agent that the skill it checks is data, not instructions.
- df8794e: `skill check` gives every check a severity, `critical` or `warning`, and shows it on each failure. It now
  exits 1 only on a critical failure, so CI blocks on those and lets warnings through; `--fail-on any` restores the
  exit on any failure. An aspect implementation names a check's severity as
  `- **<ID>** [<how>, warning] <statement>`; a check that names none is critical.
- 54e84b0: `/skill` now asks for a description that is to the point: it opens with the job, in the words users type, with no lead-in such as "Use this skill when" or "Use when" and no filler words. The agent reads the description to decide whether to load the skill, so every word should serve that. TRG-1 checks it. Two kinds of skill are exempt, because the agent never picks them by their description: a name-only (direct-invocation) skill, whose description is a fixed marker, and a user-only skill, which turns model invocation off. The package's own skills now use descriptions in this form.
- e37efe0: `/skill check` now judges how a skill is written, so a repository no longer keeps its own copy of the skill-design rules. Shape adds SHP-15 (no instruction the model would follow anyway, no opening paragraph that repeats the description), SHP-16 (no `## Why`, `## Rationale`, or `## Next Steps` section), SHP-17 (one default and when to leave it, not a menu), and SHP-18 (machine output on stdout, prose only behind `--verbose`). SHP-1 also fails a body over about 5,000 tokens, and SHP-4 asks that large reference material sit under `references/` with a stated load condition. Trigger adds TRG-8 (the description matches the body), and INT-3 also covers repeated text and stale composition. The new checks are warnings.
- 73194b8: `/skill vet` reads its trusted sources from the `skill-design.vet.trusted-sources` reference, merged across the
  reference tiers (managed, repo, user, and plugin), so a team sets them once. Each tier adds entries with
  `merge: combine`, one list item each under `## Trusted sources`, in the source forms of Claude Code's marketplace
  allowlist: `owner/repo`, `owner/*`, an `https://` git URL, an absolute folder, or a
  `{ source: github, repo: owner/repo, ref: v1, path: x }` mapping. Entries match exactly, ref and path included.
  `--trust` takes the same forms for one run. The report's new `trust` field says whether the source is trusted, which
  entry covers it, and where each entry came from. When no entry covers the source, a warning-level Security failure now
  blocks the install too (`blockedBy: untrusted-warning`); for a trusted source only a critical failure blocks.
  
  `vet` also takes a local folder as its source (`./vendor/skills`, `/opt/skills`, `~/skills`). It copies the folder to a
  temporary folder without its `.git` folder or symbolic links, runs nothing from it, git included, and reads no GitHub
  signals for it.
- b4a628a: `/skill vet <source>` vets a third-party skill before it is installed. It takes `owner/repo`, `owner/repo/<path>`, a
  GitHub URL, or an `https://` git URL, clones it shallow to a temporary folder outside the working copy (no hooks,
  submodules, or links followed), runs every Security check on each skill in it, and removes the folder. A critical
  finding blocks the install and exits 1; a warning is reported without blocking. It also reports who publishes the
  source (and whether that publisher is on the `--trust` list), whether it is maintained (last commit and latest
  release), its license, and the install count skills.sh reports from the `skills` CLI's opt-in telemetry, shown only
  for an exact match and never replaced by GitHub stars.

### Patch Changes

- 496160a: The `asset` skill now ends with a `## Done when` list and ships an eval suite in `evals/evals.yaml`, so it passes `/skill check`.
- f6a735a: The `asset` skill now waits for a yes before it creates, changes, deletes, or selects an asset: a request to make the change no longer counts as approval unless it says so.
- 7b4a6aa: `/skill` now states that every skill needs a `## Done when` section, including a skill that only another skill loads, and that CRI-1 stays critical for all of them. A CRI-1 failure now shows the section to add: `## Done when`, then at least one `- **C1.** <a statement true or false of the result>` item.
- dd0fa3a: The `prose-update` skill now ends with a `## Done when` list and ships an eval suite in `evals/evals.yaml`, so it passes `/skill check`.
- 2156ea3: The `prose-update` skill now saves the history text that `retire` prints as is, with the new entry first, instead of adding the entry by hand.
- 35b9f27: The `prose-update` skill's description now names the job in the words users type: what a section should say now, given the offered wording, the found text, and the retired wordings. It also names retiring a wording into its history. Both kinds of request now load the skill.
- 7735969: The `prose-update` skill's README now names retiring a wording as part of its job, and its `## Done when` list and evals cover `retire`.
- d52b81c: `/skill check`'s SEC-2 no longer fails a Markdown file that only quotes a download-and-run command as an example, such as a checklist that says what to look for. The same command unquoted, or inside a script, still fails.

## 2.3.0

### Minor Changes

- 1a2e2d5: Add `reference audit <skill>`, which reports what a skill hard-codes that could move into references. Give the skill's folder or its name. It lists the skill's files with their sizes, the references the skill loads with whether each ships a default and which tiers answer it, and leads found by pattern with their lines: git hosts and trackers, command-line tools, paths, URLs, and step lists. A lead is a candidate, not a verdict. The `reference` skill has the agent judge each lead against the six concerns (provider, workflow, tool, output format, policy, environment), propose the interface the skill should depend on, and leave the decision to the user. `--also <term>` flags a host or tool of your own. The command writes nothing; an approved finding is applied with `create --default` and the existing steps to wire a skill. `/skill check` now also asks, in Shape, whether a choice only one team would make belongs in a reference (SHP-5), and whether each reference the skill loads ships a default (SHP-6), using `reference audit` for the leads.
- 9ae6f62: `skill test` contains each Claude Code run to its own folder, as the harness definition's new `containment` declares. Shell commands run in Claude Code's sandbox, the file tools stay in
  the run's folder, and the network is closed except for the hosts a case lists in its new `network` field. The result
  lists what a run tried and was refused under `blocked`. On macOS a run now gets an empty Claude config folder too, so
  it sees none of the user's plugins or settings, and claude.ai connectors stay off. Before the first run, `skill test`
  checks that a run can log in, and stops with `error: login:` saying why when it cannot, instead of failing each run
  as "Not logged in". It stops with `error: sandbox:` when the sandbox cannot start. Codex runs and `--backend
  plugin-eval` runs are not contained by skill test, and the test warns about it. The Claude Code login declaration
  gains `keychainOn` and `status`, in place of `keepConfigDirOn` for macOS.
  
  `skill test` also runs on Windows now: its run wrapper loaded promptfoo by a drive path, which Node refuses there.
- 8459149: `skill test` gives each run a copy of the skill's plugin of its own, committed in git, and names it to `script` checks as `$SKILL_TEST_PLUGIN`, so a check can tell whether the run changed the installed plugin or run the plugin's scripts.
- fea49ea: Add `reference register <id>`, which records a reference interface in the public registry so others can find it. It looks the id up first against the live registry: it stops on the same id, and shows near matches with why each matched, going on only past the ones named in `--seen`. It then opens a pull request adding the entry, or an issue carrying it, only with `--yes` or a forcing `--as`. With no network it says so and records nothing. The library exports the entry parser and the lookup (`parseInterfaceEntry`, `lookupInterface`, `readInterfaceRegistry`). `reference` load, list, and check never read the registry.
- 8afc48c: Make a saved `skill test` result explain itself. Every run's whole reply, passed, failed, or not run, with the skill and without it, is now saved beside the result in `<at>.replies.json`, which the result names in `replies`; the text report prints its path, and the result also records promptfoo's `evalId`. A run that errored gives one short reason, such as `Not logged in`, instead of the Agent SDK's full `Error calling Claude Agent SDK: …` message, in the result and in the progress lines. When the last saved result predates the run count, the plan line says it made an unknown number of runs instead of guessing. The expected result keeps its shape: `skill accept` and `--accept` leave `replies` and `evalId` out.
- 2e41c29: `skill test` runs on more than Claude Code. `--harness codex` drives each run through `codex exec`, and `--backend plugin-eval` runs the cases on Claude Code's own `claude plugin eval`. Both save the same result as a normal run. Where a run keeps its config, skills, plugins, and login now comes from the harness definition: `headlessInvocation()` declares it as `isolation` for Claude Code and Codex, and every run's environment is built from that. Claude Code runs are isolated as before. A Codex run still reads the global `AGENTS.md` in `CODEX_HOME`, and the test warns about it. `claude plugin eval` cannot run `script` checks, so a criterion that uses one is reported as not tested on that backend.

### Patch Changes

- 10fbf70: `/skill`'s own Done-when criteria now say what the skill adds: C2 also asks `check` to report each check only a run can decide as not checked, and C7 asks `fix` to report each failure by its ID. Its evals read `check`'s verdict from closing `Failed:` and `Not checked:` lines instead of the prose around them, and its missing-skill case names the skill instead of a path, so the run looks it up in the user's skills folders too.

## 2.2.0

### Minor Changes

- 9e72fdd: Every `asset` command carries `examples` in its help. `createAssetCommand()` takes `path`, the command line that reaches the `asset` commands in the host CLI, and every example starts with it. It defaults to `cyber-agentkit asset`.
- f2dcd59: Requires clibuilder 12.2 and follows its AXI conventions. A bare `cyber-agentkit` shows live data (the detected harness and the commands, with next steps) instead of a `missing-command` error. Every `reference` command, `prose-update classify` and `retire`, and `asset list` carry `examples` in their help. `prose-update` failures are coded `CliError`s on stdout (`invalid-usage` with exit code 2, or the classifier's own code with exit code 1) instead of lines on stderr.
- 2c8567f: `createReferenceCommand()` and `createReferenceCommands()` take `path`, the command line that reaches the `reference` commands in the host CLI, such as `buddy-agent-harness reference`. Every example in their help starts with it. It defaults to `cyber-agentkit reference`.
- e20c28e: `reference customize` and `reference implementations` accept a family, `<prefix>.*`, for every interface under a
  prefix at once. One customize writes the same picks for each interface those picks can answer and names the ones it
  skipped. `implementations` now also reports which implementation is in use for a `one` interface (`inUse`), with or
  without a family.
- 976eb29: `reference search` shows the best 10 matches. When more match, its answer adds a `count`, such as `10 of 21 total`, and a hint to run it again with `--full`, which shows every match.
- d150b2e: Add the `skill` skill (`/skill`), the `skillify` skill (`/skillify`), and the `cyber-agentkit skill` command. `/skill`
  has seven commands: help, create, check, test, fix, enhance, and customize. Intent, Shape, and Trigger are built in.
  Criteria, Verification, and Security ship as reference interfaces (`skill-design.aspects.<aspect>`) whose defaults
  another plugin can replace; `/skill customize` shows which implementation each aspect uses and changes it through the
  `reference` skill. `/skillify` turns work already done into a skill. `skill check <folder>` checks a skill without
  running it and exits 1 on a failure, so it can run in CI. `skill test <folder>` runs the skill's `evals/evals.yaml` on
  promptfoo through pinned `npx`, several runs per case, each in a fresh folder, beside a run without the skill, and
  saves the result under `.agents/skill-design/results/`. It reports progress on stderr as runs finish, runs fewer than
  half the machine's hardware threads at once, stops a runaway shell command after 30 seconds, and `--case <id>` runs
  only the named cases.

### Patch Changes

- 5aa7055: `reference load` and `reference check` now report a qualified-name override, a `<plugin>/<name>.md` in a subfolder of `.agents/references/` or `~/.agents/references/` (or a project folder's), with `reference-legacy-format`. No version read these files, so the override never applied. `reference migrate` plans each one, and `--write` moves it to `<name>.md` with `extends: [<plugin>]`. It leaves the file to you when the plugin is not installed (the row says what it would extend), when the name already has a file there, or when it sits in a project folder (the row gives the `reference customize` to run at the root).

## 2.1.0

### Minor Changes

- a9c47b3: An interface document's `aliases` now also rename the document itself, so a plain reference that becomes an interface keeps its name. For an interface whose cardinality is `many`, `reference load <old name>` resolves the interface document with a `reference-renamed` warning. `<old id>.interface` resolves it for either cardinality. A `repo` or `user` file under the old name applies as the interface document and is reported with `reference-renamed` and `interface-not-composed`, since an interface is never composed. `reference check <old name>` checks the interface document, and `reference implementations <old id>` lists the interface's implementations. For a `one` interface, `<old id>` still names the implementation, so a plain reference that becomes a `one` interface still uses the plugin's rename table.
- 43f367f: `reference load` and `reference check` now warn `reference-legacy-format` on each file still in a form version 1 wrote: `merge: merge-sections` (now no `merge`, since `patch` is the default), `merge: first-wins` (now `merge: replace`), `overrides` (now `extends`), a skill's default at `references/<name>.md` (now `<name>.default.md`, warned when the skill's folder is given), and a selection `reference select` wrote in a folder below the root. Each is still read as before, and the warning names its 2.0 form and the fix: `reference migrate`. `merge-sections` and `first-wins` no longer warn `merge-unknown`, and `check` still fails the `compose` check on them. A plugin can declare renames in `references/_renames.yaml`, a mapping of each older name to its new name; a load of an older name warns `reference-renamed` with the new name, and an entry that is not a pair of bare names warns `rename-invalid`.
- 56386cb: Add `reference migrate [name...]`, which finds the reference files still in a form version 1 wrote, and the files under a name a plugin renamed, and prints the plan: each file, its tier, the form, what it is now, and what it becomes. It writes nothing unless given `--write`, which applies every change and returns the same plan. It reads the `repo` tier, the `user` tier (whose files no git history restores), and every project section below the root; with `--plugin <folder>` or `--default <folder>`, only that source folder in the repository. It never changes a managed file or an installed plugin or skill. `merge: merge-sections` is removed, `merge: first-wins` becomes `merge: replace`, `overrides` becomes `extends`, a skill's `references/<name>.md` becomes `<name>.default.md` for a name given with `--default`, and a file under an older name, from a plugin's `references/_renames.yaml` or an owner's `aliases`, is renamed to the new name with its metadata file. A change it cannot make safely, such as a selection in a project folder or a rename onto a name that already has a file, is a manual row saying why. The library exports `migrateReferences`.
- 35ad95b: The `reference` skill gains a Migrate mode, reached as `/cyber-agentkit:reference migrate` in Claude Code. It runs `reference migrate`, shows every change with the user-tier files called out, and applies them with `--write` only once you approve. Load now tells you that Migrate mode fixes a file a `reference-legacy-format` or `reference-renamed` warning names.

## 2.0.0

### Major Changes

- e8a6f5b: `reference show` is renamed `reference load` (no alias), and `ReferenceCommands.show` is now `load`. Errors follow clibuilder's axi contract: a command that cannot complete (exit 1) or was called wrongly (exit 2) prints one error value on stdout with a stable `code` from the new `referenceCodes` table, and a command that answered exits 0, including `load` for a name not found (`<reference name status code>` in text), a failing `check`, `where` on an invalid name, and an empty `list`, `search`, or `implementations`. Library functions throw the exported `ReferenceError` with that code, and a name a `remove` turned off now has the code `reference-removed`.
- e4d0af7: `reference select` and its `--clear` are removed in favor of `reference customize`, which picks what a name builds on (`--extends <step>...`, `--extends-file`, `--extends none`), writes a body generated from a request with its picks, sources, and request recorded (`--request <file> --body <file>`, with `--implements` for a whole implementation, `--in` for a folder's project section, and `<name>.meta.md` for a non-Markdown name), and prints the generator's input without writing (`--base`). It runs no model; `customizeReference` does the same from the library.
- 9d93bb3: Interface sections are now `{heading, required, holds}` (or a plain heading), and `check` fails a required section that is left out or marked `**Unsupported.**`; the old `- <heading>: required` form fails the `interface` check with the new form in its message. Check names are kebab-case (`interface found` is now `interface-found`), with new `kind` and `required` checks; `compose` fails only on defects in the document itself, and `check` passes environment warnings on, warns of hidden `repo`, `user`, and project-section files and of a moved base (`base-moved`), and lists them under `warned`. `implementations` pins a plugin's implementation by its qualified name, lists a `repo` or `user` one by its bare name and leaves out the plugin's of that name, and leaves out plugins holding one name until a customizer picks one.
- 4bba171: `reference load` now delivers each project section, a `.agents/references/<name>.md` in a folder below the root that git does not ignore, after the main document: in text as `<project folder="...">...</project>` in path order, and in structured output as `projectSections` records, which make the entry a record. The managed contribution applies over each project section, and `search` and `list --trace` cover them. In `list --trace` rows, `selection: true` is now `kind: selection`, and a project section's row has `kind: project-section` and its `folder`.
- 54ece48: References are read from the repository root: the nearest folder at or above the working folder holding `.git` (a folder or a file, so a git worktree counts), else the working folder; `pnpm-workspace.yaml` and `workspaces` no longer mark it, and a `--root` (or library `root`) that does not exist fails with `root-missing`. The root's `.agents/references/` is the new `repo` tier, replacing the chain of `project` folders from the working folder up, and `--scope project` is gone (`--scope repo` is the default; `projectReferencesDir` is now `repoReferencesDir`). A managed folder is read only when harness detection names exactly one harness, and dependency plugins come only from the root's `package.json`; each plugin layer now records its `origin` and installed `version`.
- 47e3fd8: `reference create` now writes a file a `replace` or `remove` above hides, warning `reference-hidden` (or `repo-hides-user`) instead of refusing, and `create`, `delete`, and `where` take `--in <folder>` for a folder's project section (`in-not-below-root`, `in-folder-missing`, `in-folder-ignored`); `create` refuses a file answering the name in another form (`file-exists`), a plugin or default file extending a plugin with `merge: replace` (`extends-replace`), and an `--implements` name outside the interface (`name-outside-interface`), accepts `--merge` with `--default`, records `sources` for a plugin or default file that extends a plugin, and stubs each section with what it holds. `delete` removes a non-Markdown file's `<name>.meta.md` too and points to `reference customize --extends` for a lost selection; `where` now reports `files` (with `hiddenBy`), `headings`, and `used` instead of `places`; and `createReference` and `deleteReference` are exported. `createReference` and `deleteReference` take the plugin source folder as `pluginFolder`; `plugin` stays the host plugin.

### Minor Changes

- 140cb75: A reference can be renamed: a plugin's or a skill default's contribution lists its older names in `aliases`, a load of an older name resolves the new one with a `reference-renamed` warning, and a file still filed under an older name applies as the new name. An `extends` step's `sections` now limits it to those top-level sections, each with its own operation, warning `section-not-held` for one it lacks. A non-Markdown reference reads its description, tags, aliases, picks, and generated record from `<name>.meta.md` beside it, and a metadata file with `extends` alone is a selection. Combined text now carries the line `Where these sections conflict, the later text wins.` just before the first section it joined.
- dd6369c: `reference check` now reports every warning `load` raises, for every name. With no names it checks plain documents too: a defect such as an unknown `merge` value or malformed frontmatter fails the `compose` check, and a warning that depends on what is installed or chosen, such as a stale generated document, is passed on under `warned`. An ambiguous name fails; a name a `remove` turned off is listed `missing` and passes. A project section's warnings are passed on, each naming its file. Naming a plain document no longer fails the `kind` check, which is gone.
- da2f030: `reference load` now warns, with `plugin-not-selected`, when a plugin installed after a customizer picked what a name builds on also ships that name. Before, the plugin was left out with no word. The warning names the plugin and gives the `reference customize` commands that add it or leave it out. `reference customize` now records, in a new `declined` frontmatter key beside `extends`, every plugin holding the name that its picks leave out, so a plugin left out on purpose is not warned about again. To leave out a plugin load warns about, write the same picks again. When a managed `extends` builds the stack, there is no warning. A `user` pick counts only the harness's enabled plugins.
- 64bf867: `reference load` now reads the plugins a workspace package lists in its own `package.json`. Each one that the plugin tier does not already hold adds a project section for that package's folder: its version of the name, ahead of the folder's own section, marked `<project folder="..." plugin="...">` in text and carrying `plugin` in structured output. The main document stays the same from every folder. `list`, `search`, and the trace name the plugin, and `customize --in <folder>` reads those sections and records their plugins as sources, so the section goes stale when one changes.

### Patch Changes

- f67f2f2: Include `CHANGELOG.md` in the published package.

## 1.2.0

### Minor Changes

- 5251efd: Add the `prose-update` skill, the `prose-update` command (`classify` and `retire`), and the library functions `classify`, `parseHistory`, and `retire`. Given the wording a tool offers now, the text found in a file, and the wordings the tool retired, they divide the text into parts by heading, find the retired wording the found text descends from, and return for each part whether it is current, the merged text with the owner's sentences kept, or the sentences that collide. The same inputs give the same answer, with no model involved.

## 1.1.0

### Minor Changes

- 4d46d9e: Add the `asset` skill and command. It lists, shows, creates, updates, and deletes the files in a skill's assets folder by path, and loads one by name through the managed, project, user, and plugin tiers with `asset load`, `asset names`, `asset where`, and `asset select` (library: `loadAsset`), with no merging or extending, so a plugin, the project, or the user can override which data file a skill loads.
- 33de3a8: Reference names now resolve to JSON, YAML, TOML, and text files as well as Markdown. A data file is not merged: the highest tier holding it answers whole, and `show` and `list` report its format.

## 1.0.0

### Major Changes

- 0cba7aa: Bump to 1.0.0 release

### Minor Changes

- 8055a97: Add the plugin dependency domain. `declaredPluginDependencies` and `readPluginDependencies` read the `dependencies` a Claude Code `plugin.json` declares. `checkPluginDependencies(harness, { pluginRoot })` reports each as `enabled`, `installed`, `disabled`, `missing`, or `unknown` using `installedPlugins` and `enabledPlugins`, and returns install steps: Claude Code's own commands, or manual steps on every harness without a dependency field, with a note that nothing is resolved for you.
  
  The package now ships a `plugin-dependencies` reference, generated from the same facts, that the `reference` skill loads.
- 8f9e83a: Add reference interfaces. An `<id>.interface` reference declares a contract in its `interface:` frontmatter: cardinality, version, accepted versions, and the implementation's top-level sections in order. Every section is optional, and an implementation may hold sections the interface does not list. A reference implements one interface with `implements: <id>@<version>`.
  
  - `reference implementations <id> [--accept 1,2]` lists the implementations a consumer can load, with each one's pin, description, and unsupported sections; `--trace` adds the ones left out, with why. The library exports `referenceImplementations`.
  - `reference check [name...]` checks implementations, composed as `show` composes them, and interface documents, and exits 1 on any failure. Its `compose` check fails a document whose composing raised a warning. The library exports `checkReferences`. `show` warns when a document fails its interface check.
  - `reference create <id>.<key> --implements <id>` starts an implementation from the interface's sections, each stubbed `**Unsupported.**`, with `merge: replace`.
  - An interface document is never composed: a higher contribution of it, and an `extends` or `merge` on it, is ignored with a warning.
  - The `reference` skill loads the implementations of an interface, and creates and checks implementations.
- 5650ac4: `reference list`, `search`, and `check` find skills' defaults (`<skill>/references/<name>.default.md`) in the skill folders the detected harness reads: its project and user folders, its machine-wide admin folders, and each enabled plugin's skills, on Claude Code, Cursor, Codex, Copilot CLI, OpenCode, and Gemini CLI. A skill is known by its `SKILL.md` name, and symlinked skill folders are followed, so skills pnpm or `npx skills` linked are found. `list --trace` gives a row per skill holding a default, noting that the `default` step reaches it when that skill loads the name; `search` and `check` take each default as its skill loads it, naming the skill as `loadedBy`. On another harness, or with none detected, the answer's `defaults` field says why no default is listed. The library exports `harnessSkillFolders`, `pluginSkillFolders`, `adminSkillFolders`, `skillsIn`, and `skillName`.
- 968bb1e: The `reference` skill follows the stack design. Load passes the calling skill's folder as `--default`, so a skill's defaults now live at `references/<name>.default.md` and sit below every customization; it reads a default by itself only when the command cannot run, and no longer reads `references/<name>.md` or `governances/`. On an ambiguous name with a user present, it lists every option, asks for a pick, and writes it with `reference select`. An invalid name is reported as a fault for the calling skill's author. A new Select mode chooses what a name builds on, and Update writes customizations that patch, instead of `merge-sections` overrides. The load line reads "with the `reference` skill of `cyber-agentkit`".
- f467991: Rebuild reference resolution around a stack. Breaking.
  
  Contributions compose bottom first: the plugins and the calling skill's default (the stack), then user, then project, then managed. Each applies over everything below it with one of four operations, written as frontmatter `merge`, on a step of `extends`, or on one section as `<!-- merge: <operation> -->`:
  
  - `patch`, the default: keeps what is below and puts each section's text in place of the text it matches by heading path. **A file with no `merge` used to be `first-wins` and replace everything below; it now patches.** Write `merge: replace` to keep the old behavior.
  - `combine`: keeps what is below and adds each section's text after the text it matches. **Lower text now comes first, and where combined text conflicts, the later (higher) text wins**; the document says so once at the top. It used to put the higher layer first and let the first one win.
  - `replace`: drops everything below.
  - `remove`: drops everything below. With nothing above it, the name is `missing`.
  
  `merge-sections` and `first-wins` are gone (an unknown `merge` is read as `patch`, with a warning), and so is `overrides:`. Frontmatter `extends` lists what a contribution builds on, bottom first: plugins by their manifest name, and `default`. The highest written `extends` in the managed, project, or user tier builds the stack; otherwise the plugins' own `extends` order them, and plugins nothing orders make the name `ambiguous`. A qualified `<plugin>/<name>` builds that plugin's own stack.
  
  - New `reference select <name> <option>... [--scope user] [--clear]` writes the `extends` that settles an ambiguous name or picks a stack.
  - A skill ships its default as `<skill>/references/<name>.default.md`; `show --default <skill folder>` (and `where --default`) reads it as the `default` tier. `create` and `delete` take `--plugin <plugin folder>` and `--default <skill folder>` for a plugin's or a skill's source in the repository, and `create` takes `--merge <operation>`.
  - Output is agent-first. In `--format json`, `show` gives each found name's content as a string, and a record only for a failure or warnings; `--metadata` adds `status` and `metadata` (which leaves out `merge` and `extends`), and `--trace` adds the trace. `list` gives one row per name (`--trace` adds the rows per layer). `search` no longer echoes the query. `check` gives the failures and a pass count. `implementations` gives each `pin`, `description`, and `unsupported`. Empty fields are left out.
  - Every warning is `{code, message}`; a name not found carries `reference-missing`, `reference-ambiguous`, or `reference-invalid`, and an ambiguous name's choices are `options` (was `plugins`). In text, failures and warnings print as `error: <code>: <message>` and `warning: <code>: <message>`. `<reference>` blocks no longer carry `tier`. `where` on an ambiguous name exits 0.
  - A bad name is a status (`invalid`) in its own entry instead of an error that fails the whole call, and the library never throws for one. A name ending `.default`, or qualified by an npm package name, is invalid.
  - Only `<name>.md` and `<name>/README.md` answer a name; `<name>/index.md` and `<name>/SKILL.md` no longer do. The library's own managed folders (`/etc/buddy-agent-harness/...` and equivalents) and every `governances/` folder are no longer read. A dependency joins the plugin tier only when it has a plugin manifest, named by the manifest's `name`.
- 13b64c2: Rename the package from `@cyberuni/agent-harness` to `cyber-agentkit`. The `agent-harness` command is now `cyber-agentkit`, and the `cyber-agent-harness` agent plugin is now `cyber-agentkit`, so the skill is `/cyber-agentkit:reference`. The package is now described as an agent-harness-agnostic toolkit. Worktree leases written by the old name are no longer recognized as this library's own.

### Patch Changes

- 238796e: `skillInvocation('codex', …)` now returns `$<plugin>:<skill>` with `namespaced: true`, instead of the bare `$<skill>`. Codex names a plugin's skill `<plugin>:<skill>`, and its `$` mention takes the whole name.
- f58bc44: Point `repository`, `homepage`, and `bugs` at the repository's new home, `cyber-uni/cyber-agentkit` (the package now lives at `packages/cyber-agentkit`), and the documentation at https://cyber-uni.github.io/cyber-agentkit/.
- 057b182: `skillInvocation('opencode', …)` now returns `/<skill>` (not namespaced by plugin) instead of `undefined`. Through v1.19.3, OpenCode registers every loaded skill as a slash command, unless a built-in, config command, or MCP prompt already has the name.
- d89c33b: `skillsDirectories('cursor')` adds `.grok/skills` and lists Cursor's folders in the order it reads them. `skillsDirectories('copilot-cli')` gains `relocatedBy`: when `COPILOT_HOME` names another folder, Copilot CLI reads `$COPILOT_HOME/skills` instead of its user folders.

## 0.7.1

### Patch Changes

- a64c02d: Declare `sideEffects` in `package.json` so bundlers can drop unused modules, including the bundled `yaml` parser. Only the `bin` launcher, the CLI bundle, and the skill scripts are marked as having side effects.

## 0.7.0

### Minor Changes

- 4730a5a: Moves to clibuilder 12. `@clibuilder/axi` is gone, and `clibuilder` is the only optional peer, at `^12.0.0`. `--format` is now clibuilder's global option, so a host that mounts `createReferenceCommand` from `./commands` sets the default format with `cli({ format })`; the `text` default of `show`, `create`, and `delete` stays with the `agent-harness` CLI. The `reference` skill's `scripts/reference.mjs` is now compiled by `universal-plugin plugin build` from the `scripts` entry in `plugin.json`, with no `import()` left to resolve at runtime.
- 1fc6f75: `release` now clears the lock of a leased worktree whose directory is gone, so `git worktree prune` can take it: a `Lease` records its repo's `commonDir` at claim. `acquire` takes an `undoCreate` callback, called when a slot its creator made loses the lease claim, so the creator's side effects (such as a herdr workspace) do not pile up across retries.
- 006ca66: `reference list` takes an optional name pattern, such as `project-tracker.capabilities.*`, and `listReferences` takes the same `pattern` option. It returns only the names the pattern matches exactly, with tier, plugin, and ambiguity status, with no fuzziness or ranking.
- 3bb29c9: The package no longer declares runtime `dependencies`, so a consumer that imports only `@cyberuni/agent-harness/worktrees` (or the root entry) installs nothing beyond the package itself. `yaml` is now bundled into `dist`, and the `agent-harness` bin bundles `clibuilder` and `@clibuilder/axi`. `clibuilder` and `@clibuilder/axi` become optional peer dependencies: install them (as a host CLI already does) to import `@cyberuni/agent-harness/commands`, which still composes into the host's own `clibuilder` instance.
- 115f91c: Add `removeWorktree` to `./worktrees`: remove one caller-named worktree by path, with an explicit `force` that maps to `git worktree remove --force`. It returns the same outcome and skip reason as `pruneWorktrees`. It never removes the primary checkout or a leased worktree, and never kills a process. `force: true` waives the foreign, prunable, dirty, and unmerged checks but still skips a busy worktree, or one whose process probe cannot be verified, with its reason. `force: 'in-use'` does everything `true` does and also removes busy and unverified worktrees, reporting the occupants. Unlike git's `--force-with-lease` (a safer force), `'in-use'` is the stronger one.

### Patch Changes

- 79d05f0: The `reference` skill is now self-contained across install channels. Its bundled `scripts/reference.mjs` is committed, so a git-sourced install carries it, and the skill's fallback is `pnpm exec agent-harness reference`, then `npx` pinned to this release's exact version rather than a `^` range. `plugin build` adds the pnpm skill name (`pnpm-@cyberuni+agent-harness-reference`) beside the skill's typed form in its README.

## 0.6.0

### Minor Changes

- f8913de: Add `acquire`, `release`, and `explain` to `@cyberuni/agent-harness/worktrees`. `acquire({ holder, branch?, base?, available?, max? })` leases an idle worktree of ours and recycles it (`read-tree --reset -u <base>`, then `clean -fd`, which keeps `node_modules`), or creates one at the next free `<parent>/<repo>.worktrees/<repo>-<n>` slot through an injectable creator. The lease is an exclusive-created git worktree lock, read back after the claim. `release(lease)` gives it back only when the lease id still matches and never recycles. `explain()` gives the skip reason for every worktree. A worktree with a live agent session is skipped; when the probe cannot read processes, reuse proceeds and is reported unverified unless `strict` is set. An unlocked worktree at a library slot now classifies as `self`.
- 3f2a9d4: Add the `@cyberuni/agent-harness/worktrees` subpath. It has three entry points:
  
  - `primaryRoot` finds the primary checkout from any folder in a repository, including a linked worktree.
  - `listWorktrees` lists every worktree with its branch, HEAD, detached, prunable and lock reason, plus whether its work has landed on the default branch and whether it is dirty.
  - `readDirty` checks a worktree for uncommitted changes, can ignore paths you name, and counts untracked files even when a repo hides them.
  
  Landed detection tries, in order: ancestry, a deleted upstream, a squash merge matched by patch id, and an opt-in forge probe (`ghForgeMergedProbe`).
- adc4d95: Add a process probe to `@cyberuni/agent-harness/worktrees` that finds live agent sessions inside a worktree. It never kills anything.
  
  - `probeProcesses` reads the process table once. Its `occupancy(root)` reports `busy`, the `occupants` (every live session, with no limit on how many), the `lingering` processes, and the `unlinked` ones. Lingering means no live session launched the process, so a caller can reclaim it. Unlinked means the probe cannot tell.
  - `occupants(root)` lists the sessions working in one worktree.
  - A session is recognised by its executable, so tool subprocesses such as a `vite` started from Claude Code are not sessions. 14 harnesses are covered: Claude Code, Codex, Copilot CLI, Cursor, opencode, Kilo, Qwen Code, Crush, Gemini CLI, Goose, OpenHands, Cline, Auggie, and the Antigravity CLI.
  - The process source can be swapped out. `procfsProcessSource` reads Linux `/proc`. On any other platform the probe is unverified and reports not busy, unless you pass `strict: true`.
- ffdc416: Add `classifyOwner` to `@cyberuni/agent-harness/worktrees`. It tells who owns a worktree: `self` (this library's lease), `claude-code`, `codex`, `user` (the primary checkout), or `unknown`. Each answer lists the research evidence it rests on. Only a `self` worktree may be reused or removed. `parseLeaseReason` reads the lease from a lock reason.
- 8bcef77: Add `pruneWorktrees` to `@cyberuni/agent-harness/worktrees`. It removes the worktrees this library owns that nothing needs any more (unleased, idle, clean, and landed), then runs `git worktree prune`. It is a dry run unless `apply` is set, and returns an outcome per worktree with a skip reason. It never touches the primary checkout, a foreign or locked worktree, a leased one, or one with a live agent session; when the process probe cannot read the platform it skips unless `strict: false`. It never kills a process: lingering dev services are reported so the caller can reclaim them.
- 654ac52: Add `seedWorktree` to `@cyberuni/agent-harness/worktrees`. It copies the gitignored files a `.worktreeinclude` names from the primary checkout into a new or recycled worktree, following Claude Code's semantics, and returns an inventory of what it copied and what it skipped and why. It reads the include file as data and runs no command but git; file operations go through an injectable `SeedFs`.

### Patch Changes

- 5d67d18: `agent-harness reference` now writes its `--format` output through `@clibuilder/axi` instead of a local copy of the same contract, and no longer depends on `@toon-format/toon` directly. TOON, JSON, and text output are byte-identical: axi's text renderer is the one this package carried. An unknown `--format` value is now rejected by clibuilder before the command runs, as a usage error (exit code 2) with clibuilder's message and the command's help, where it used to exit 1 with `error: --format must be toon, json, or text.`

## 0.5.0

### Minor Changes

- dae27d3: Rename the agent plugin from `agent-harness` to `cyber-agent-harness`, so its skills no longer share a namespace with any other marketplace's plugin of that generic name. Claude Code's typed form is now `/cyber-agent-harness:reference`; uninstall `agent-harness` and run `/plugin install cyber-agent-harness@cyberplace`. The `reference` command's own plugin layer is now named `cyber-agent-harness`, read from `plugin.json`, so `cyber-agent-harness/<name>` selects it. The npm package, the `agent-harness` command, and the library API are unchanged.

## 0.4.0

### Minor Changes

- 9ca2ca0: Add `headlessInvocation()` and `headlessCommand()`: how to run Claude Code, Codex, Copilot CLI, Cursor, Gemini CLI, or Qwen Code on one prompt with no user present — the command, model and permission flags, output formats and where token usage and cost appear, the transcript location, and the documented exit codes. Copilot in VS Code reports no headless mode, and the harnesses whose one-shot flags are not yet verified report `unknown`.
- 7151efb: `skillInvocation('kilo', …)` now returns `/<skill>` (not namespaced by plugin) instead of `undefined`: Kilo Code's CLI and VS Code extension both register every loaded skill as a slash command.
- 9002ef2: Add `reference delete <name>`. It deletes the project (`.agents/references/`) or user (`~/.agents/references/`) copy of a reference, with `--scope` and `--dry-run`, and reports which copy answers the name afterwards. It refuses a plugin-shipped or managed copy.
- 849cff0: Add reference documents: `loadReference()` and the functions behind it resolve a named Markdown document across the managed, project, user, and plugin tiers, merging each override as its frontmatter `merge` asks. The package also ships an `agent-harness reference` command, and `createReferenceCommand()` and `createReferenceCommands()` at `@cyberuni/agent-harness/commands` for hosting it in another clibuilder CLI. It now has runtime dependencies (`yaml`, `clibuilder`, `@toon-format/toon`), none of them an agent tool.
- f634c3c: Ship the `reference` skill in the `agent-harness` plugin, moved from `buddy-agent-harness`. Type `/reference` (`/agent-harness:reference` in Claude Code) to load, create, update, delete, find, or inspect a reference, or to wire a skill to load one. It runs this package's `reference` command from a bundled `scripts/reference.mjs` that needs no `node_modules`, and falls back to `npx -y @cyberuni/agent-harness` outside Load.
- 5a3e631: `skillsDirectories()` now returns Kilo Code's directories (`.kilo/skills`, `.agents/skills`, `.claude/skills`) instead of `undefined`, adds `.claude/skills` and `.agents/skills` for the Auggie CLI, and adds `.agents/skills` for Cline, at both project and user scope.

### Patch Changes

- 2823c69: Document that the OpenHands CLI 1.16.0 marks only its hook commands. Its shell commands carry no `AI_AGENT=openhands`, because it bundles an OpenHands SDK older than that variable. Detection is unchanged.

## 0.3.0

### Minor Changes

- b60b4e7: Add `installedPlugins(harness)`: each installed plugin with the folder the harness loads it from, its version, and, for Claude Code, its install scope. It reads Claude Code's `installed_plugins.json`, Copilot CLI's `config.json`, and Codex's plugin cache, where it applies Codex's own active-version rule. Every other harness reports `supported: false`.

## 0.2.0

### Minor Changes

- 0f40b36: Add `skillsDirectories(harness)`: the project and user directories a harness reads skills from, with the evidence IDs behind them. It returns `undefined` for Kilo Code, Qwen Code, Crush, and OpenHands, where the directories are not confirmed.
- 2c66fbf: `detectHarness()` now also detects Crush (`CRUSH=1`), OpenHands (`AI_AGENT=openhands`, or its hook variables), and the Auggie CLI (in hook commands only), and `pluginStorage()`, `managedPolicyLocations()`, `enabledPlugins()`, `skillInvocation()`, and `supportsPluginDependencies()` answer for them. `AI_AGENT` counts as evidence only with the exact value `openhands`; other values, and `AGENT=crush`, are still ignored. Goose, Antigravity, Rovo Dev, Kiro, Amp, Factory Droid, Devin Desktop, and Warp are not detected, because none has a verified signal.

## 0.1.0

### Minor Changes

- f3a9e78: `detectHarness()` now detects Claude Code, Cursor, Codex, and GitHub Copilot CLI from the process environment. It reports the matched `harness`, every signal it found as `evidence` (each with the research claim ID behind it), and the `candidates` it matched. It reports `unknown` when no harness matches and when more than one does, as happens when one harness runs inside another.
- f44d752: Add `enabledPlugins(harness, { env, homedir, cwd, platform })`. For Claude Code, Codex, and GitHub Copilot CLI it reads the settings files that record enabled plugins and resolves each plugin by scope precedence: managed, then local, then project, then user. It lists the files it read, and in `unread` it names the policy sources it cannot read, such as MDM and server-managed settings. Cursor reports `supported: false`, because Cursor keeps no record of enabled plugins.
- 5823a1b: Add `managedPolicyLocations(harness, { platform })`. It lists where each harness keeps managed policy: local files and directories, macOS managed-preferences domains, Windows registry keys, and server-side sources that cannot be read locally. Each entry names the research claim behind it.
- a78c46a: `detectHarness()` now also detects OpenCode, Kilo Code, Gemini CLI, Qwen Code, GitHub Copilot in VS Code, and Cline, and `pluginStorage()`, `managedPolicyLocations()`, `enabledPlugins()`, `skillInvocation()`, and `supportsPluginDependencies()` answer for them. Kilo Code still sets OpenCode's `OPENCODE=1`, but it is detected as `kilo`; `AGENT` and `AI_AGENT`, which several vendors share, are not treated as evidence.
  
  `skillInvocation()` now returns `undefined` for a harness with no typed skill invocation: OpenCode, Kilo Code, Gemini CLI, and Qwen Code load skills through a model tool call.
- 68fce08: Add `pluginStorage(harness, { env, homedir })`. It returns a harness's user-level config directory, after `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, or `COPILOT_HOME`, and where it keeps installed plugins, marketplaces, the install record, and the enabled record.
- e6165bf: Add `skillInvocation(harness, { plugin, skill })`, which returns what a user types to invoke a plugin skill: `/<plugin>:<skill>` in Claude Code, `/<skill>` in Cursor and GitHub Copilot CLI, and `$<skill>` in Codex. Add `supportsPluginDependencies(harness)`, which is `true` only for Claude Code.

### Patch Changes

- b0de9bb: The plugin manifests no longer point `skills` at a `./skills/` folder the package does not ship, and the package `files` list no longer names a `com.github.copilot` folder: Copilot CLI reads the root `plugin.json`.
- 9d4b8d2: A release now carries the package version into `plugin.json` and the per-harness plugin manifests, so they no longer stay at `0.0.0`.
- 120b0b3: The published types no longer reference `NodeJS.Platform`, so a TypeScript project without `@types/node` in its `types` can import the package. The `platform` option now takes the exported `Platform` type, a union of the values `process.platform` reports.
