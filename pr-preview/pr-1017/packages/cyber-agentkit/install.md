# Install

> Install cyber-agentkit as a library, as a command, or as an agent plugin, and run your first reference command.

Pick the form that matches how you will use it. The library and the command come from the same npm
package. The plugin is the same package packaged for an agent harness.

## As a library or command

Node 22.12 or later in the 22 line, or Node 24 or later, is required, as the package declares in `engines`.

```sh
npm install cyber-agentkit
```

Run the command without installing it:

```sh
npx -y cyber-agentkit reference list
```

With the package installed, `npx cyber-agentkit reference list` or `pnpm exec cyber-agentkit reference list`
runs the same command.

In a pnpm workspace where only a nested package depends on `cyber-agentkit`, `npx` run from the root
finds that copy, looks for its command in the root's `node_modules/.bin`, and fails with
`cyber-agentkit: not found`. Run it from that package's folder with `pnpm exec`, or point `npx` at a
folder with no `node_modules` so it downloads its own copy:

```sh
npx -y --prefix="$(mktemp -d)" cyber-agentkit reference list
```

## As an agent plugin

The plugin is named `cyber-agentkit`. Its `plugin.json` declares four harnesses: `claude-code`,
`cursor`, `codex`, and `copilot-cli`. The commands here use the `cyber-uni/marketplace` marketplace, whose
catalog names itself `cyber-uni`. To use another marketplace that lists the plugin, such as your company's,
add its source and put the name its catalog gives itself after the `@`.

In Claude Code:

```sh
claude plugin marketplace add cyber-uni/marketplace
claude plugin install cyber-agentkit@cyber-uni
```

In Codex:

```sh
codex plugin marketplace add cyber-uni/marketplace
codex plugin add cyber-agentkit@cyber-uni
```

In Copilot CLI:

```sh
copilot plugin marketplace add cyber-uni/marketplace
copilot plugin install cyber-agentkit@cyber-uni
```

In Copilot in VS Code 1.114 or later, open this link on your own machine. VS Code asks you to confirm. The link
does not work in a remote window or in VS Code for the web.

```text
vscode://chat-plugin/install?source=cyber-uni/marketplace&plugin=cyber-agentkit
```

For Cursor, install the plugin with Cursor's own plugin command. The package ships a `.cursor-plugin`
manifest.

### From VS Code

With the [AIL extension](https://marketplace.visualstudio.com/items?itemName=unional.vscode-ail), run
**Agent Instruction Language: Install cyber-agentkit Plugin** from the Command Palette. Pick the harnesses, then a
marketplace for each.

## Check it works

In the repository where you installed the plugin, ask the agent:

> Which references exist?

The agent loads the [`reference` skill](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/skills/reference/),
which runs the [`list`](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/cli/reference-list/) command and
reports the layers it read. From a shell, the same check is:

```sh
npx -y cyber-agentkit reference list
```

## Use the skill

Describe what you want done with a reference. You do not name the command:

1. Ask the agent to create one: "Create a repo reference called release-checklist." It shows you the path and the content, and writes only after you approve.
2. Ask it to read one: "Show me release-checklist."
3. Ask why a copy won: "Why does release-checklist resolve to that file?"
4. Ask it to change one for you: "Make release-checklist ask for a changelog entry." It drafts the change from your request and writes it only after you approve.

[The skill page](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/skills/reference/) lists every kind of request
and what the agent does for each.

## Use the command

Run `reference` subcommands directly when you script around them. The default `toon` format is
compact for agents; add `--format json` to pipe the answer to another tool.

```sh
npx cyber-agentkit reference search release
npx cyber-agentkit reference load release-checklist
npx cyber-agentkit reference load release-checklist --trace
```

The [CLI reference](https://cyber-uni.github.io/cyber-agentkit/pr-preview/pr-1017/packages/cyber-agentkit/cli/) documents every command and option.