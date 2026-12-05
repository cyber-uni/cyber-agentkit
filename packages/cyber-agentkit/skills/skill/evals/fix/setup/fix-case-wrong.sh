#!/bin/sh
# The saved test result lives in a gitignored results folder, so each run starts from a seed copy of it. The run folder
# is already a repository root, where the result is looked up; the checks compare the skill folder with its snapshot.
set -e
mkdir -p .agents/skill-design/results/release-notes
cp seed/latest.json seed/at.replies.json .agents/skill-design/results/release-notes/
find .agents/skills -type f -exec sha256sum {} + | sort > seed/skill.sha256
