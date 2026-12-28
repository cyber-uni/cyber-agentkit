#!/bin/sh
# An installed plugin whose guide opted in to the instruction language and labels its rules. It is made here because this
# repository ignores node_modules, and committed so a check can tell what the run changed.
set -e
plugin=node_modules/acme-release
mkdir -p "$plugin/.claude-plugin" "$plugin/references"
echo '{ "name": "demo", "version": "1.0.0", "private": true, "dependencies": { "acme-release": "1.0.0" } }' > package.json
echo '{ "name": "acme-release", "version": "1.0.0" }' > "$plugin/package.json"
echo '{ "name": "acme-release", "version": "1.0.0", "description": "Acme release guides." }' > "$plugin/plugin.json"
cp "$plugin/plugin.json" "$plugin/.claude-plugin/plugin.json"
cat > "$plugin/references/release-checklist.md" <<'GUIDE'
<!-- ail 1.0 -->

## Release

Follow these rules for every release.

- **R1** Run the tests before you tag.
- **R2** Post the release notes in the team wiki.
- **R3** Never tag on a Friday.
GUIDE
git config --global user.name setup
git config --global user.email setup@example.com
git add package.json node_modules
git commit -qm "chore: add acme-release"
