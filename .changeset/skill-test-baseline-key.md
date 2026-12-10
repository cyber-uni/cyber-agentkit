---
"cyber-agentkit": patch
---

`skill test` reuses a case's baseline runs across more changes. The baseline key's plugin part now covers only what a run without the skill can load: the plugin's manifests, its other skills, and its other components. It leaves out source, tests, lockfiles, build configs, the plugin's own README and CHANGELOG, every skill's eval folder, `package.json` fields Node does not read, and the `version` in `plugin.json`. The provider part is now a version number, bumped only by a provider change that can alter a run's result, instead of a hash of the provider's source. When a case's entry holds baseline runs it cannot reuse, `--estimate` and the text report print `baseline rerun:` with the reason, such as `plugin, model changed`, and the result lists it under `baselineRerun`. An entry records the hash of each key part beside its key under `hashes.baselineParts`.

The key's form changed, so every baseline recorded before this release runs once more on the next test. Its entries then record the new key and its parts.
