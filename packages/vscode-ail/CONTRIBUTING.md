# Contributing to vscode-ail

The grammars are in [`ail-textmate`](../ail-textmate). `pnpm build` copies them into `syntaxes/`; do not edit the copy.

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

A change to the grammar in `ail-textmate` reaches users through this extension, so its changeset names `vscode-ail`.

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
