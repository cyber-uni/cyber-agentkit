---
description: How an agent builds the code a skill ships, after adding or changing it and before running it. A repository adds its own steps with merge combine.
tags: [skill, build]
notice: "One tier of the reference `skill.build`. Another tier may override it: resolve it with the `reference` skill (`reference load skill.build`), and read this file only when that cannot run."
---

## Build

A skill may ship code that does a fixed job the same way every time: scripts, or programs from C, C++, Rust, Java and
the like. After you add or change that code, and before anything runs it, build it the way this project builds.

1. Work out the toolchain from the repository: its manifests, lockfiles, build files, scripts, README and CI
   configuration. Use the project's own build, not one you bring. A Python project builds and installs as Python
   does, and a JavaScript-only project adds no TypeScript.
2. Take only the steps this skill's code needs. A skill whose code runs as written, such as a plain script with no
   compile step, needs no build: say so and go on.
3. Show the exact command before its first run, then run it. Do not only print it. When it fails, report the output
   and stop; do not run the skill's code on a stale build.
4. Run it again whenever the code changes after that, and before `skill test` and `skill check` run the skill's code.

A project adds steps the toolchain does not show, such as a code generator or a custom target, in its own copy of this
reference, which applies over this text.
