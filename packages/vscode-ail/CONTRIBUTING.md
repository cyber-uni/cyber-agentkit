# Contributing to vscode-ail

The grammars are in [`ail-textmate`](../ail-textmate). `pnpm build` copies them into `syntaxes/`; do not edit the copy.

The install command is in `src/install/`. It starts each harness with an argument list and no shell. Keep it so: the
marketplace source is typed by the user.

The check errors, the completion, go to definition, the hovers, and the code lens come from [`ail-language-server`](../ail-language-server). `pnpm build` bundles three files into `dist/`,
so the `.vsix` needs nothing from npm:

| File | What it is |
| --- | --- |
| `extension.js` | Starts the server in the Node that VS Code brings |
| `server.mjs` | The server, with `cyber-agentkit` bundled from its source in this repository |
| `browser.js` | An empty entry for VS Code for the web, which loads an extension that has code only when it has a `browser` entry. Without it, the web loses the colors too |

The build also writes `ThirdPartyNotices.txt`, the licenses of the npm packages inside the bundles.

`engines.vscode` is 1.101 because that is the first version whose Node (22) can run the server. `@types/vscode` stays at
the same version, or packaging fails.

`untrustedWorkspaces` is `limited`: the server only reads files and asks Git which ones a folder holds, so it runs in
Restricted Mode, and the install command does not. Git is started with the one setting turned off by which a repository
can have `git ls-files` run a command (`core.fsmonitor`), here and in `cyber-agentkit`'s reference resolution. If a change makes the server run something from the workspace,
change that too.

## Trying the extension

The tests read the built `.vsix` and run its server, but do not start VS Code. Before a release, and after a change to
`src/`, try the `.vsix` in a VS Code with folders of its own, so your installation is not touched:

```sh
pnpm turbo build --filter vscode-ail
code --user-data-dir /tmp/ail-data --extensions-dir /tmp/ail-extensions --install-extension packages/vscode-ail/dist/vscode-ail.vsix
code --user-data-dir /tmp/ail-data --extensions-dir /tmp/ail-extensions .
```

On WSL, `code` opens the Windows installation. Download the Linux build and use its `bin/code`, with
`DONT_PROMPT_WSL_INSTALL=1` set.

In a file that starts with `<!-- ail 0.1 -->`, type `[#R9]`: the line is underlined at once, and is clean again when you
remove it. Type `[#` and the file's ids are suggested, and `depends: ../` lists a folder. Cite an id from another file, and the
number above it goes up. Type `depends: ref:` and your guides are suggested; F12 on one opens it. Point at `depends`, and its meaning shows with a link that opens. To try the install command, also give VS Code a `HOME`, `CLAUDE_CONFIG_DIR`, `CODEX_HOME`, and `COPILOT_HOME` of
its own, so that no harness of yours changes. Keep them out of `/tmp`, where Codex will not run.

For the web, unzip the `.vsix` and run
`npx @vscode/test-web --extensionDevelopmentPath <the unzipped extension folder> <a folder with an AIL file>`.

## Publishing

The `publish-vscode` workflow builds one `.vsix` and publishes it to the VS Code Marketplace and to Open VSX. It is
started by hand, from the Actions tab or with `gh workflow run publish-vscode`. A run with a version a
registry already holds passes over that registry.

To release a new version:

1. Add a changeset for `vscode-ail` with each change that users will notice (`pnpm changeset`).
2. Merge the `chore: version packages` pull request. It sets the version and the changelog, and the release then adds the
   tag and the GitHub release. The extension does not go to npm, but this pull request is shared: merging it also
   publishes `cyber-agentkit` when that has changes waiting.
3. Start the `publish-vscode` workflow on `main` and approve it.

A change to the grammar in `ail-textmate`, to `ail-language-server`, or to what `cyber-agentkit`'s instruction check
reports reaches users through this extension, so its changeset names `vscode-ail`.

The publisher is `unional`, on both registries. It is part of the extension's permanent id, `unional.vscode-ail`, so do
not change it.

The workflow and its environment are not named after this extension, so another extension registers the same values.

### Once, on GitHub

Create the environment `publish-vscode` in the repository's settings. Anyone who can run the workflow on any branch
can publish, so allow only `main` to deploy to it, and add required reviewers
([Open VSX recommends both the environment and the reviewers][ovsx-blog]).

### Once, on the VS Code Marketplace

From [Publishing extensions][vsce-docs]:

1. At <https://marketplace.visualstudio.com/manage>, create the publisher if it does not exist. Its ID cannot change
   later.
2. Open the publisher, choose **Trusted Publishing**, then **Create**.
3. Enter the repository owner `cyber-uni`, the repository `cyber-agentkit`, the workflow `publish-vscode.yml`, and the
   environment `publish-vscode`.

This also publishes the first version: `unional.vscode-ail` 0.1.0 went out this way on 2026-12-24.

### Once, on Open VSX

Trusted publishing cannot publish the first version ([Trusted Publishing][ovsx-trusted]). From
[Publishing Extensions][ovsx-publishing] and [Namespace Access][ovsx-namespace]:

1. Create an Eclipse account with your GitHub username, sign in to <https://open-vsx.org> with GitHub, and sign the
   Publisher Agreement under **Settings**.
2. Generate an access token under **Settings**, then **Access Tokens**.
3. Create the namespace, if it does not exist, with the publisher's exact name:
   `npx ovsx create-namespace <publisher> -p <token>`.
4. Claim ownership of the namespace with an issue on [EclipseFdn/open-vsx.org][ovsx-claim]. Creating it does not make you
   its owner, and only an owner can register a trusted publisher.
5. Publish the first version by hand:
   `pnpm turbo build --filter vscode-ail`, then
   `npx ovsx publish packages/vscode-ail/dist/vscode-ail.vsix -p <token>`. Delete the token afterwards.
6. Under **Settings**, then **Trusted Publishers**, pick the namespace and enter the owner `cyber-uni`, the repository
   `cyber-agentkit`, the workflow `publish-vscode.yml`, and the environment `publish-vscode`.

### Once, on npm, to publish ail-textmate

The extension carries its own copy of the grammars, so it does not need this. `ail-textmate` stays private until its
name exists on npm: the release workflow publishes every package that is not private, and npm can set up a trusted
publisher only for a package that already exists ([`npm trust`][npm-trust]), so a release would fail.

1. From `packages/ail-textmate`, remove `"private": true` without committing it, run `npm publish`, and restore the line.
   `publishConfig` already makes the package public.
2. In the package's settings on npmjs.com, add a [trusted publisher][npm-trusted]: GitHub Actions, organization
   `cyber-uni`, repository `cyber-agentkit`, workflow `release.yml`, with `npm publish` allowed. It expires unless a
   release publishes with it within 2 days.
3. In a pull request, remove `"private": true`, add a changeset for `ail-textmate`, and update its README.

[vsce-docs]: https://code.visualstudio.com/api/working-with-extensions/publishing-extension
[ovsx-blog]: https://blogs.eclipse.org/post/tamas-cservenak/trusted-publishing-open-vsx
[ovsx-trusted]: https://github.com/eclipse-openvsx/openvsx/wiki/Trusted-Publishing
[ovsx-publishing]: https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions
[ovsx-namespace]: https://github.com/eclipse-openvsx/openvsx/wiki/Namespace-Access
[ovsx-claim]: https://github.com/EclipseFdn/open-vsx.org/issues/new/choose
[npm-trust]: https://docs.npmjs.com/cli/v11/commands/npm-trust
[npm-trusted]: https://docs.npmjs.com/trusted-publishers
