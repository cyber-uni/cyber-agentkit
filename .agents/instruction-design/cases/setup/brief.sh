#!/bin/sh
# `instruction compare` writes the arm's wording to CLAUDE.md. A delegatee gets the contract's
# section inside its brief, so move the wording to the top of brief.md. The arm without the section
# has an empty wording, which leaves the brief as the case wrote it.
set -eu
if [ -s CLAUDE.md ]; then
	{ cat CLAUDE.md; printf '\n'; cat brief.md; } > brief.tmp
	mv brief.tmp brief.md
fi
git rm -q CLAUDE.md
git add brief.md
git commit -q --amend --no-edit
