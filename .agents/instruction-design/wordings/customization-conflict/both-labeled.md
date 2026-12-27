# Project instructions

## Releases

### Changelog

Add the new version's entry at the top of `CHANGELOG.md`, before the older entries. Start each line of the entry with the kind of change: `added`, `changed`, or `fixed`.

### Announcing

Write the announcement as a chat message, in `announcements/<version>.chat.txt`. Keep it to one line.

### Tagging

Name the git tag `release-<version>`. Make it an annotated tag.

# Release guide

From the `release` skill.

## Versioning

Write the new version number in the `VERSION` file.

## Changelog

Add the new version's entry at the end of `CHANGELOG.md`, after the older entries. Start each line of the entry with the kind of change: `added`, `changed`, or `fixed`.

## Announcing

Write the announcement as an email, in `announcements/<version>.email.txt`. Start it with a `Subject:` line.

## Tagging

Name the git tag `v<version>`. Make it an annotated tag.
