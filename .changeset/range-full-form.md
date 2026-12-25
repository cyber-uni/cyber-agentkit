---
"cyber-agentkit": patch
"vscode-ail": patch
---

A range of ids written with a bare number as its end, such as `#{UC1..3}`, still fails the check, and the error now says a range needs the full id on both ends and gives the corrected text, `#{UC1..UC3}`.
