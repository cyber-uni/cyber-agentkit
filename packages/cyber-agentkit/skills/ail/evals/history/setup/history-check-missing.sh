#!/bin/sh
# A plugin repository on the branch `reword`, two commits after it left `main`. The branch rewords two sections: `commits`
# with its old wording retired first, and `delegation` with no new history entry, though its history holds an older one.
# `main` then moved on and reworded `testing`, which this branch did not touch. Only `delegation` fails the check.
set -e
git config --global user.name setup
git config --global user.email setup@example.com

reword() { # <section> <old text> <new text>
	sed "s/$2/$3/" "sections/$1.md" > "$HOME/section.md"
	cat "$HOME/section.md" > "sections/$1.md"
}
retire() { # <section> <heading> <wording>
	cat > "sections/$1.history.md" <<-HISTORY
	## Superseded 2026-12-04 — say it more exactly

	\`\`\`markdown
	## $2

	$3
	\`\`\`
	HISTORY
}

git checkout -q -b reword
retire commits Commits 'Commit each finished change on its own.'
reword commits 'each finished change on its own' 'each finished change as soon as its tests pass'
git add sections
git commit -qm 'docs: say when to commit'
reword delegation 'mechanical work' 'mechanical work and broad searches'
git add sections
git commit -qm 'docs: delegate broad searches too'

git checkout -q main
retire testing Testing 'Run the tests before each commit.'
reword testing 'before each commit' 'before each commit and each push'
git add sections
git commit -qm 'docs: run the tests before a push too'
git checkout -q reword
