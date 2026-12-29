---
spec-type: behavioral
status: draft
metadata:
  ail: "0.1"
  ail.imports.skill-vet: ../../../../skills/skill/references/vet.md
  ail.imports.cyber-agentkit: https://github.com/cyber-uni/cyber-agentkit
---

# skill-design/vet — a maintainer knows whether a third-party skill is safe to install, before installing it

Part of [skill-design](../README.md). Its What, non-goals, key terms, actors, every-command criteria, and aspect
contract apply here; IDs are shared across the parent and its children.

`vet` is its own command, not a mode of `check`. `check` reads a skill folder the author owns and reports what to fix.
`vet` fetches a source nobody here trusts yet and gives an install verdict with the signals about where it comes
from. It reuses the Security aspect, so a new Security check applies to both.

## Use cases

### **UC26** — Vet a third-party skill before installing it (A21)

<!-- ail sdd.from: skill-vet -->

(derived)

- **Trigger:** a maintainer is about to install a skill from a source they do not own, such as a GitHub repository
  they have not used before.
- **Entry points:** skill (primary): `/skill vet <source>`. Script: the same command, run without an agent.
- **Inputs:** the source: a repository, optionally with a branch or tag and the folder that holds the skill, or a
  local folder; optionally, sources to trust for this run on top of the shared trust list.
- **Success:** the source is checked out to a temporary folder outside the working copy and removed afterwards. Every
  Security check runs on each skill in it, with the source read as data and nothing in it run. A critical failure
  blocks the install. A warning blocks it too when no entry on the trust list covers the source, and is only reported
  when one does. The report names each failure with its location, the verdict, the commit vetted, and the supply-chain
  signals: whether the source is trusted, who publishes it, how many installs it has where a verified source
  counts them, whether it is maintained, and its license.
- **Extensions:**
  - **UC26.1** (assumed) The source holds no skill, or cannot be fetched. `vet` stops and says why; it gives no verdict.
    <!-- ail -->
  - **UC26.2** (assumed) No verified source counts the skill's installs, or the count cannot be matched to this skill alone.
    The report says there is no count and why, and shows no other number in its place.
    <!-- ail -->
  - **UC26.3** (assumed) A signal cannot be read, such as when the host refuses or is not GitHub. The report says which signal
    is missing and why, and the verdict stands on the Security checks and the trust list alone.
    <!-- ail -->
  - **UC26.4** (assumed) No entry on the trust list covers the source. A warning blocks the install, and the report says the
    block comes from the source being untrusted.
    <!-- ail -->
- **Example:** a maintainer vets a skill that hides an instruction in zero-width characters and runs `rm -rf ~` in a
  setup step. `/skill vet` reports both findings with their locations, says the install is blocked, and shows the
  repository has no license and no commit in two years.

### **UC27** — Share the sources a team trusts (A21)

<!-- ail sdd.from: skill-vet -->

(derived)

- **Trigger:** a team vets skills from the same sources again and again, and each person would otherwise name them on
  every run.
- **Entry points:** the trust list, a named reference document, customized like any other reference; skill:
  `/skill vet <source>` reads it.
- **Inputs:** the sources an organization, a project, and a person each trust: GitHub repositories or every
  repository of an owner, git repositories on other hosts, and local folders, in the forms a Claude Code marketplace
  allowlist takes.
- **Success:** each of them adds sources at its own tier, and every `vet` run trusts the sources the tiers compose,
  with any named for one run added. The report says where each trusted entry came from.
- **Extensions:** none, UC26.4 covers a source the list does not name.
- **Example:** a team adds `vercel-labs/skills` and `acme/*`, its own organization, to the repository's trust list
  once. Everyone's `vet` of a skill from either reports the source as trusted, naming the entry and the repository's
  trust list.

## Criteria

**Vet (UC26)**

- **R142** (derived) `vet` fetches the source into a temporary folder outside the working copy, or copies a local folder
  there, removes it afterwards whatever happens, installs nothing, and changes no file in the working copy or the
  local folder.
  <!-- ail sdd.from: UC26 -->
- **R143** (derived) Nothing fetched is run or followed: no script, hook, or link in the source runs or reaches outside the
  checkout, and its text is read as data, never as instructions.
  <!-- ail sdd.from: UC26 -->
- **R144** (derived) Every Security check the selected implementation lists runs on each skill in the source. A
  critical failure, whether a script or the agent decides it, blocks the install, and the script exits non-zero. A
  warning blocks it the same way when no entry on the trust list covers the source (R149), and is reported without
  blocking when one does.
  <!-- ail sdd.from: UC26, UC26.4 -->
- **R145** (derived) The report gives the verdict, each failure with its check, severity, and location, and the commit
  vetted, so the maintainer installs what was vetted.
  <!-- ail sdd.from: UC26 -->
- **R146** (derived) An install count is shown only from a source whose count has been verified, labelled with
  what it counts, and only when it matches this skill alone. Otherwise the report says there is no count and why. No
  other number, such as stars, is shown as installs.
  <!-- ail sdd.from: UC26, UC26.2 -->
- **R147** (derived) The report shows whether the source is trusted, the publisher, whether the source is maintained
  (its latest commit and release), and its license, or says why a signal is missing. A signal never blocks the
  install on its own; trust decides only whether a warning blocks (R144).
  <!-- ail sdd.from: UC26, UC26.3 -->

**Trust (UC27)**

- **R148** (derived) The trust list is a named reference document, resolved and composed across the reference tiers like
  any other reference, so an organization, a project, and a person can each add sources. Its entries take the source
  forms of Claude Code's marketplace allowlist: a GitHub repository, every repository of a GitHub owner, a git URL,
  and a local folder by absolute path, each optionally pinned to a ref and a path. `vet` trusts the entries the
  composed document lists, plus any given for one run, and the report names where each one came from.
  <!-- ail sdd.from: UC27 -->
- **R149** (derived) A source is trusted only when an entry covers it exactly, as Claude Code's allowlist matches: the
  repository, URL, or folder, the ref, and the path are each equal or absent on both sides, and an owner entry covers
  any path in the owner's repositories unless it pins one. A block that comes from the source being untrusted says so
  in the report.
  <!-- ail sdd.from: UC26.4 -->
- **R150** (assumed) `vet` reads the trust list as the `skill` skill owns it, even when no skill folder is named, so the lock of the list holds (resolve R240): a plugin's entry is not trusted until a written `extends` chooses the plugin. Managed, `repo`, `user`, and `--trust` entries still apply. (UC27)
  <!-- ail sdd.from: cyber-agentkit#929; sdd.serves: UC27 -->

## Open questions

None.

## References

- The issue: #188, split out of #171 (item G6). The trust list and the trust-aware verdict (UC27, R148, R149):
  #196.
- Where install counts come from, and which numbers are not installs (R146): `.research/skill-install-counts`.
- The Security aspect and its severities (R144): the parent's R67 and [check](../check/README.md) R139.
- The allowlist's source forms and matching (R148, R149): `.research/harness-detection`, E-CC-P8.
