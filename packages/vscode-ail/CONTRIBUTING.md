# Contributing to vscode-ail

The grammars are in [`ail-textmate`](../ail-textmate). `pnpm build` copies them into `syntaxes/`; do not edit the copy.

## Publishing

The `publish-vscode-ail` workflow builds one `.vsix` and publishes it to the VS Code Marketplace and to Open VSX. It is
started by hand, from the Actions tab or with `gh workflow run publish-vscode-ail`. To release a new version, change
`version` in `package.json` first; a run with a version a registry already holds passes over that registry.

The publisher is the `publisher` line in `package.json`. `cyber-uni` is a placeholder the owner has not confirmed.
Change that line before the setup below if another publisher owns the extension: it becomes part of the extension's
permanent id.

### Once, on GitHub

Create the environment `publish-vscode-ail` in the repository's settings. Anyone who can run the workflow on any branch
can publish, so allow only `main` to deploy to it, and add required reviewers
([Open VSX recommends both the environment and the reviewers][ovsx-blog]).

### Once, on the VS Code Marketplace

From [Publishing extensions][vsce-docs]:

1. At <https://marketplace.visualstudio.com/manage>, create the publisher if it does not exist. Its ID cannot change
   later.
2. Open the publisher, choose **Trusted Publishing**, then **Create**.
3. Enter the repository owner `cyber-uni`, the repository `cyber-agentkit`, the workflow `publish-vscode-ail.yml`, and the
   environment `publish-vscode-ail`.

The page does not say whether a policy can publish an extension that does not exist yet. If the first run is refused,
publish the first version by hand, as the same page describes.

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
   `cyber-agentkit`, the workflow `publish-vscode-ail.yml`, and the environment `publish-vscode-ail`.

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
